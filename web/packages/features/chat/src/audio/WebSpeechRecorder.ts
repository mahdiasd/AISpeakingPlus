/**
 * On-device Whistle browser speech recorder.
 *
 * - `getUserMedia` capture with echo cancellation / noise suppression / AGC.
 * - Native-rate {@link AudioContext} capture downsampled in software to mono 16 kHz Float32 samples.
 * - RMS voice-activity detection (`> 0.003`) driving a 5-second silence auto-pause.
 */

/** Target capture sample rate for Whistle STT. */
export const TARGET_SAMPLE_RATE = 16000;

/** RMS threshold above which a frame counts as voice activity. */
export const VOICE_RMS_THRESHOLD = 0.003;

/** Continuous silence (ms) after which recording auto-pauses. */
export const SILENCE_TIMEOUT_MS = 5000;

/** Window size for the fallback `ScriptProcessorNode`. */
const PROCESSOR_BUFFER_SIZE = 2048;

/** Root-mean-square amplitude of a (downsampled) frame. */
export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const value = samples[i] ?? 0;
    sumSquares += value * value;
  }
  return Math.sqrt(sumSquares / samples.length);
}

/** Linearly averages a Float32 buffer from `sourceRate` down to `targetRate`. */
export function downsampleBuffer(
  buffer: Float32Array,
  sourceRate: number,
  targetRate: number,
): Float32Array {
  if (sourceRate === targetRate || buffer.length === 0) return buffer;
  const ratio = sourceRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i += 1) {
      accum += buffer[i] ?? 0;
      count += 1;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

/** Detects iOS / iPadOS WebKit (where `permissions.query` misbehaves). */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent ?? '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * Re-arms a timer every time activity is reported and fires once after `timeoutMs` of
 * continuous silence. Used for the 5-second voice-activity auto-pause.
 */
export class SilenceTimer {
  private handle: ReturnType<typeof setTimeout> | null = null;
  private active = false;

  constructor(
    private readonly timeoutMs: number,
    private readonly onElapsed: () => void,
  ) {}

  get isActive(): boolean {
    return this.active;
  }

  start(): void {
    this.active = true;
    this.reset();
  }

  reset(): void {
    if (!this.active) return;
    if (this.handle !== null) clearTimeout(this.handle);
    this.handle = setTimeout(() => {
      if (this.active) this.onElapsed();
    }, this.timeoutMs);
  }

  stop(): void {
    this.active = false;
    if (this.handle !== null) {
      clearTimeout(this.handle);
      this.handle = null;
    }
  }
}

export interface WebSpeechRecorderCallbacks {
  readonly onFloatSamples?: (samples: Float32Array) => void;
  readonly onSilence?: () => void;
  readonly onReady?: () => void;
  readonly onError?: (message: string) => void;
}

export interface WebSpeechRecorderOptions {
  readonly getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  readonly audioContextFactory?: () => AudioContext;
  readonly silenceTimeoutMs?: number;
}

/**
 * Captures microphone audio, downsamples it to 16 kHz Float32 samples, and
 * streams frames to on-device Whistle STT while monitoring voice activity.
 */
export class WebSpeechRecorder {
  private readonly options: WebSpeechRecorderOptions;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private zeroGain: GainNode | null = null;
  private silence: SilenceTimer | null = null;
  private callbacks: WebSpeechRecorderCallbacks = {};
  private recording = false;

  constructor(options: WebSpeechRecorderOptions = {}) {
    this.options = options;
  }

  /** Reads microphone permission state without prompting (iOS-safe). */
  async checkMicrophonePermission(): Promise<boolean> {
    if (isIOSDevice()) {
      return readStoredMicPermission() === true;
    }
    const permissions = (navigator as unknown as { permissions?: Permissions }).permissions;
    if (!permissions?.query) return readStoredMicPermission() ?? true;
    try {
      const result = await permissions.query({ name: 'microphone' as PermissionName });
      const granted = result.state === 'granted';
      if (granted) storeMicPermission(true);
      return granted;
    } catch {
      return readStoredMicPermission() ?? false;
    }
  }

  /** Prompts for microphone access (must be called synchronously within a user gesture on iOS). */
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await this.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) track.stop();
      storeMicPermission(true);
      return true;
    } catch {
      storeMicPermission(false);
      return false;
    }
  }

  /** Starts 16 kHz microphone capture for on-device Whistle STT. */
  async start(callbacks: WebSpeechRecorderCallbacks): Promise<void> {
    this.callbacks = callbacks;
    this.recording = true;
    this.silence = new SilenceTimer(
      this.options.silenceTimeoutMs ?? SILENCE_TIMEOUT_MS,
      () => callbacks.onSilence?.(),
    );
    this.silence.start();
    await this.startPcmCapture();
  }

  /** Stops capture and flushes any pending state. */
  stop(): void {
    this.recording = false;
    this.silence?.stop();
    this.silence = null;
    if (this.processor) {
      try {
        this.processor.disconnect();
        this.processor.onaudioprocess = null;
      } catch {
        // ignore
      }
      this.processor = null;
    }
    if (this.zeroGain) {
      try {
        this.zeroGain.disconnect();
      } catch {
        // ignore
      }
      this.zeroGain = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore
      }
      this.source = null;
    }
    if (this.context) {
      try {
        void this.context.close();
      } catch {
        // ignore
      }
      this.context = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
  }

  private async startPcmCapture(): Promise<void> {
    try {
      this.stream = await this.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      this.callbacks.onError?.(describeGetUserMediaError(error));
      return;
    }

    if (!this.recording) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
      return;
    }

    try {
      const factory =
        this.options.audioContextFactory ??
        (() => {
          const Ctor =
            (globalThis as unknown as { AudioContext?: new () => AudioContext }).AudioContext ??
            (globalThis as unknown as { webkitAudioContext?: new () => AudioContext })
              .webkitAudioContext;
          if (!Ctor) throw new Error('AudioContext unavailable');
          return new Ctor();
        });
      const context = factory();
      this.context = context;
      if (context.state === 'suspended') void context.resume().catch(() => {});

      const source = context.createMediaStreamSource(this.stream);
      this.source = source;
      const processor = context.createScriptProcessor(PROCESSOR_BUFFER_SIZE, 1, 1);
      this.processor = processor;
      const zeroGain = context.createGain();
      zeroGain.gain.value = 0;
      this.zeroGain = zeroGain;

      processor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!this.recording) return;
        const input = event.inputBuffer.getChannelData(0);
        const ctxRate = this.context?.sampleRate ?? TARGET_SAMPLE_RATE;
        const downsampled = downsampleBuffer(input, ctxRate, TARGET_SAMPLE_RATE);
        if (downsampled.length === 0) return;
        if (computeRms(downsampled) > VOICE_RMS_THRESHOLD) {
          this.silence?.reset();
        }
        this.callbacks.onFloatSamples?.(downsampled);
      };

      source.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(context.destination);
      this.silence?.reset();
      this.callbacks.onReady?.();
    } catch (error) {
      this.callbacks.onError?.(describeAudioGraphError(error));
    }
  }

  private getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
    if (this.options.getUserMedia) return this.options.getUserMedia(constraints);
    return navigator.mediaDevices.getUserMedia(constraints);
  }
}

function readStoredMicPermission(): boolean | null {
  try {
    const raw = globalThis.localStorage?.getItem('mic_perm_granted');
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore
  }
  return null;
}

function storeMicPermission(granted: boolean): void {
  try {
    if (granted) globalThis.localStorage?.setItem('mic_perm_granted', 'true');
    else globalThis.localStorage?.removeItem('mic_perm_granted');
  } catch {
    // ignore
  }
}

function formatRawError(error: unknown): string {
  const err = error as { name?: string; message?: string } | null | undefined;
  const name = err?.name ?? '';
  const message = err?.message ?? '';
  if (name && message) return `${name}: ${message}`;
  if (name || message) return name || message;
  return String(error ?? '');
}

function describeGetUserMediaError(error: unknown): string {
  const name = (error as { name?: string })?.name ?? '';
  const raw = formatRawError(error);
  const suffix = raw ? ` (${raw})` : '';
  if (/NotAllowed|Permission/i.test(name)) {
    return `دسترسی میکروفون رد شد. لطفاً از تنظیمات مرورگر اجازه دسترسی به میکروفون را بدهید.${suffix}`;
  }
  if (/NotFound|DevicesNotFound/i.test(name)) {
    return `میکروفونی روی دستگاه پیدا نشد. لطفاً میکروفون را بررسی کنید.${suffix}`;
  }
  return `امکان دسترسی به میکروفون وجود ندارد. لطفاً دسترسی مرورگر را بررسی کنید.${suffix}`;
}

function describeAudioGraphError(error: unknown): string {
  const raw = formatRawError(error);
  return raw.length > 0
    ? `خطا در راه‌اندازی ضبط صدا (${raw}).`
    : 'خطا در راه‌اندازی ضبط صدا. لطفاً دوباره تلاش کنید.';
}
