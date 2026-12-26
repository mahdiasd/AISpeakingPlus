/**
 * On-device Whistle browser speech recorder.
 *
 * - `getUserMedia` capture with echo cancellation / noise suppression / AGC.
 * - Native-rate {@link AudioContext} capture downsampled in software to mono 16 kHz Float32 samples.
 * - RMS voice-activity detection (`>= 0.015`) with warmup, onset, pre-roll, and hangover gating,
 *   plus a 5-second silence auto-pause.
 */

/** Target capture sample rate for Whistle STT. */
export const TARGET_SAMPLE_RATE = 16000;

/** RMS threshold above which a frame counts as voice activity. */
export const VOICE_RMS_THRESHOLD = 0.015;

/** Initial mic-open samples discarded to avoid hardware click / DC transient (150ms @ 16 kHz). */
export const MIC_WARMUP_SAMPLES = 2400;

/** Consecutive above-threshold samples required to open the speech gate (100ms @ 16 kHz). */
export const SPEECH_ONSET_SAMPLES = 1600;

/** Pre-roll samples retained before speech onset so first consonants are preserved (300ms @ 16 kHz). */
export const PRE_ROLL_SAMPLES = 4800;

/** Tail samples kept open after speech drops below threshold (800ms @ 16 kHz). */
export const SILENCE_HANGOVER_SAMPLES = 12800;

/** Continuous silence (ms) after which recording auto-pauses. */
export const SILENCE_TIMEOUT_MS = 5000;

/** Window size for the audio capture processor / worklet accumulation buffer. */
const PROCESSOR_BUFFER_SIZE = 2048;

/** Unique name for the inline PCM capture AudioWorkletProcessor. */
const PCM_WORKLET_NAME = 'aispeaking-pcm-capture';

/** Inline AudioWorkletProcessor script that accumulates mono frames off the main thread. */
const PCM_WORKLET_SOURCE = `
class AiSpeakingPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = new Float32Array(${PROCESSOR_BUFFER_SIZE});
    this._offset = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];
    let i = 0;
    while (i < channel.length) {
      const remaining = this._buffer.length - this._offset;
      const toCopy = Math.min(remaining, channel.length - i);
      this._buffer.set(channel.subarray(i, i + toCopy), this._offset);
      this._offset += toCopy;
      i += toCopy;
      if (this._offset >= this._buffer.length) {
        const out = this._buffer;
        this.port.postMessage(out, [out.buffer]);
        this._buffer = new Float32Array(${PROCESSOR_BUFFER_SIZE});
        this._offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('${PCM_WORKLET_NAME}', AiSpeakingPcmCaptureProcessor);
`;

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

/** Detects Capacitor native shell (Android WebView always reports `permissions.query` as `'prompt'`). */
export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true;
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
 * Voice-activity gate that drops mic-open transients and prolonged silence while
 * preserving a short pre-roll before speech onset and a natural hangover tail.
 */
export class VoiceActivityGate {
  private warmupRemaining = MIC_WARMUP_SAMPLES;
  private preRoll: Float32Array[] = [];
  private preRollSamples = 0;
  private onsetSamples = 0;
  private hangoverRemaining = 0;
  private gateOpen = false;

  get isOpen(): boolean {
    return this.gateOpen;
  }

  get isWarmingUp(): boolean {
    return this.warmupRemaining > 0;
  }

  reset(): void {
    this.warmupRemaining = MIC_WARMUP_SAMPLES;
    this.preRoll = [];
    this.preRollSamples = 0;
    this.onsetSamples = 0;
    this.hangoverRemaining = 0;
    this.gateOpen = false;
  }

  process(samples: Float32Array): Float32Array[] {
    return this.processWithActivity(samples).chunks;
  }

  /**
   * Processes a frame and returns both gated chunks and whether voice activity was detected
   * (computed in a single RMS pass to avoid redundant work per audio buffer).
   */
  processWithActivity(samples: Float32Array): {
    readonly chunks: Float32Array[];
    readonly hasVoiceActivity: boolean;
  } {
    if (samples.length === 0) return { chunks: [], hasVoiceActivity: false };

    const wasWarmingUp = this.warmupRemaining > 0;
    let frame = samples;
    if (this.warmupRemaining > 0) {
      if (frame.length <= this.warmupRemaining) {
        this.warmupRemaining -= frame.length;
        return { chunks: [], hasVoiceActivity: false };
      }
      frame = frame.subarray(this.warmupRemaining);
      this.warmupRemaining = 0;
    }

    const rms = computeRms(frame);
    const isVoice = rms >= VOICE_RMS_THRESHOLD;
    const hasVoiceActivity = !wasWarmingUp && isVoice;

    if (!this.gateOpen) {
      this.pushPreRoll(frame);
      if (isVoice) {
        this.onsetSamples += frame.length;
      } else {
        this.onsetSamples = 0;
      }

      if (this.onsetSamples >= SPEECH_ONSET_SAMPLES) {
        this.gateOpen = true;
        this.hangoverRemaining = SILENCE_HANGOVER_SAMPLES;
        const flushed = this.preRoll;
        this.preRoll = [];
        this.preRollSamples = 0;
        return { chunks: flushed, hasVoiceActivity };
      }
      return { chunks: [], hasVoiceActivity };
    }

    if (isVoice) {
      this.hangoverRemaining = SILENCE_HANGOVER_SAMPLES;
      return { chunks: [frame], hasVoiceActivity };
    }

    if (this.hangoverRemaining > 0) {
      this.hangoverRemaining = Math.max(0, this.hangoverRemaining - frame.length);
      return { chunks: [frame], hasVoiceActivity };
    }

    this.gateOpen = false;
    this.onsetSamples = 0;
    this.preRoll = [];
    this.preRollSamples = 0;
    return { chunks: [], hasVoiceActivity };
  }

  private pushPreRoll(frame: Float32Array): void {
    this.preRoll.push(frame);
    this.preRollSamples += frame.length;

    while (this.preRollSamples > PRE_ROLL_SAMPLES && this.preRoll.length > 0) {
      const oldest = this.preRoll[0]!;
      const excess = this.preRollSamples - PRE_ROLL_SAMPLES;
      if (oldest.length <= excess) {
        this.preRoll.shift();
        this.preRollSamples -= oldest.length;
      } else {
        this.preRoll[0] = oldest.subarray(excess);
        this.preRollSamples -= excess;
      }
    }
  }
}

/**
 * Captures microphone audio, downsamples it to 16 kHz Float32 samples, and
 * streams frames to on-device Whistle STT while monitoring voice activity.
 */
export class WebSpeechRecorder {
  private readonly options: WebSpeechRecorderOptions;
  private readonly vadGate = new VoiceActivityGate();
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private zeroGain: GainNode | null = null;
  private silence: SilenceTimer | null = null;
  private callbacks: WebSpeechRecorderCallbacks = {};
  private recording = false;
  /** Bumped on every start()/stop(); lets a pending getUserMedia detect it was superseded. */
  private generation = 0;

  constructor(options: WebSpeechRecorderOptions = {}) {
    this.options = options;
  }

  /** Reads microphone permission state without prompting (iOS- & Capacitor-safe). */
  async checkMicrophonePermission(): Promise<boolean> {
    if (isIOSDevice() || isCapacitorNative()) {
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
    this.generation += 1;
    const generation = this.generation;
    this.callbacks = callbacks;
    this.recording = true;
    this.vadGate.reset();
    // The silence timer only arms once the microphone is actually capturing, so a slow
    // permission prompt cannot trigger an auto-pause.
    this.silence = new SilenceTimer(
      this.options.silenceTimeoutMs ?? SILENCE_TIMEOUT_MS,
      () => callbacks.onSilence?.(),
    );
    await this.startPcmCapture(generation);
  }

  /** Stops capture and flushes any pending state. */
  stop(): void {
    this.generation += 1;
    this.recording = false;
    this.vadGate.reset();
    this.silence?.stop();
    this.silence = null;
    if (this.workletNode) {
      try {
        this.workletNode.port.onmessage = null;
        this.workletNode.port.close?.();
        this.workletNode.disconnect();
      } catch {
        // ignore
      }
      this.workletNode = null;
    }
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

  private async startPcmCapture(generation: number): Promise<void> {
    let stream: MediaStream;
    try {
      stream = await this.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      if (generation === this.generation) {
        this.callbacks.onError?.(describeGetUserMediaError(error));
      }
      return;
    }

    // Superseded by stop() or a newer start(): release this stream without touching the
    // current session's state, so the microphone indicator never stays lit.
    if (generation !== this.generation || !this.recording) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }
    this.stream = stream;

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
      const zeroGain = context.createGain();
      zeroGain.gain.value = 0;
      this.zeroGain = zeroGain;

      const handlePcmFrame = (input: Float32Array) => {
        if (generation !== this.generation || !this.recording) return;
        const ctxRate = this.context?.sampleRate ?? TARGET_SAMPLE_RATE;
        const downsampled = downsampleBuffer(input, ctxRate, TARGET_SAMPLE_RATE);
        if (downsampled.length === 0) return;
        const { chunks, hasVoiceActivity } = this.vadGate.processWithActivity(downsampled);
        if (hasVoiceActivity) {
          this.silence?.reset();
        }
        for (const chunk of chunks) {
          this.callbacks.onFloatSamples?.(chunk);
        }
      };

      const canUseWorklet =
        Boolean(context.audioWorklet) &&
        typeof AudioWorkletNode !== 'undefined' &&
        typeof Blob !== 'undefined' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function';

      let connectedWorklet = false;
      if (canUseWorklet) {
        const blob = new Blob([PCM_WORKLET_SOURCE], { type: 'application/javascript' });
        const blobUrl = URL.createObjectURL(blob);
        try {
          await context.audioWorklet.addModule(blobUrl);
          if (generation !== this.generation || !this.recording) return;
          const workletNode = new AudioWorkletNode(context, PCM_WORKLET_NAME, {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            outputChannelCount: [1],
          });
          workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
            if (event.data instanceof Float32Array) {
              handlePcmFrame(event.data);
            }
          };
          source.connect(workletNode);
          workletNode.connect(zeroGain);
          this.workletNode = workletNode;
          connectedWorklet = true;
        } catch {
          if (generation !== this.generation || !this.recording) return;
          // Fall back to ScriptProcessorNode if AudioWorklet loading fails (CSP/older WebView).
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      }

      if (!connectedWorklet) {
        const processor = context.createScriptProcessor(PROCESSOR_BUFFER_SIZE, 1, 1);
        this.processor = processor;
        processor.onaudioprocess = (event: AudioProcessingEvent) => {
          handlePcmFrame(event.inputBuffer.getChannelData(0));
        };
        source.connect(processor);
        processor.connect(zeroGain);
      }

      zeroGain.connect(context.destination);
      this.silence?.start();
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
