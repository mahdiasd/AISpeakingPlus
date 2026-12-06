/**
 * 2026 browser speech recorder.
 *
 * Ports the `Web Audio` capture pipeline from `index.html` / `WebAudioBridge`:
 * - `getUserMedia` capture with echo cancellation / noise suppression / AGC.
 * - Native-rate {@link AudioContext} capture downsampled in software to mono 16 kHz PCM16.
 * - RMS voice-activity detection (`> 0.003`) driving a 5-second silence auto-pause.
 * - `SpeechRecognition` mode (`en-US`) with a `!isIOS` guard and WAV `transcribe` fallback.
 */

/** Target capture sample rate for the STT WebSocket. */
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

/** Converts normalized [-1, 1] float samples into little-endian signed PCM16 bytes. */
export function floatToPcm16(samples: Float32Array): Uint8Array {
  const output = new Uint8Array(samples.length * 2);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    const value = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    const intValue = Math.floor(value);
    output[i * 2] = intValue & 0xff;
    output[i * 2 + 1] = (intValue >> 8) & 0xff;
  }
  return output;
}

/** Wraps raw mono PCM16 bytes in a WAV (RIFF) container. */
export function encodeWav(pcmBytes: Uint8Array, sampleRate: number): Uint8Array {
  const buffer = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(buffer);
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, pcmBytes.length, true);
  new Uint8Array(buffer, 44).set(pcmBytes);
  return new Uint8Array(buffer);
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/** Detects iOS / iPadOS WebKit (where `SpeechRecognition` and `permissions.query` misbehave). */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent ?? '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/** Whether the browser exposes the Web Speech API (never on iOS WebKit). */
export function hasBrowserSpeechSupport(): boolean {
  if (typeof window === 'undefined') return false;
  if (isIOSDevice()) return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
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
  readonly onAudioChunk?: (pcm16: Uint8Array) => void;
  readonly onFloatSamples?: (samples: Float32Array) => void;
  readonly onSpeech?: (text: string) => void;
  readonly onSilence?: () => void;
  readonly onReady?: () => void;
  readonly onError?: (message: string) => void;
}

export interface WebSpeechRecorderOptions {
  readonly getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  readonly audioContextFactory?: () => AudioContext;
  readonly recognitionFactory?: () => unknown;
  readonly silenceTimeoutMs?: number;
}

/**
 * Captures microphone audio, downsamples it to 16 kHz PCM16, and streams frames while
 * monitoring voice activity. Supports both the app (`PCM16` streaming) and browser
 * (`SpeechRecognition`) engines.
 */
export class WebSpeechRecorder {
  private readonly options: WebSpeechRecorderOptions;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private zeroGain: GainNode | null = null;
  private recognition: { stop: () => void; start: () => void; abort?: () => void } | null = null;
  private silence: SilenceTimer | null = null;
  private callbacks: WebSpeechRecorderCallbacks = {};
  private recording = false;

  constructor(options: WebSpeechRecorderOptions = {}) {
    this.options = options;
  }

  /** Whether the browser can run native (Web Speech API) recognition. */
  hasNativeSpeechRecognition(): boolean {
    return hasBrowserSpeechSupport();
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

  /** Starts capture for the given engine (`"app"` | `"browser"`). */
  async start(engine: string, callbacks: WebSpeechRecorderCallbacks): Promise<void> {
    this.callbacks = callbacks;
    this.recording = true;
    this.silence = new SilenceTimer(
      this.options.silenceTimeoutMs ?? SILENCE_TIMEOUT_MS,
      () => callbacks.onSilence?.(),
    );
    this.silence.start();

    if (engine === 'browser' && this.hasNativeSpeechRecognition()) {
      this.startRecognition();
      return;
    }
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
    if (this.recognition) {
      const recognition = this.recognition;
      this.recognition = null;
      try {
        recognition.stop();
      } catch {
        // ignore
      }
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
        if (this.callbacks.onAudioChunk) {
          this.callbacks.onAudioChunk(floatToPcm16(downsampled));
        }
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

  private startRecognition(): void {
    try {
      const factory =
        this.options.recognitionFactory ??
        (() => {
          const w = window as unknown as {
            SpeechRecognition?: new () => unknown;
            webkitSpeechRecognition?: new () => unknown;
          };
          const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
          if (!Ctor) throw new Error('SpeechRecognition unavailable');
          return new Ctor();
        });
      const recognition = factory() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((event: unknown) => void) | null;
        onerror: ((event: { error?: string; message?: string }) => void) | null;
        onend: (() => void) | null;
        onstart: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      this.recognition = recognition;
      recognition.lang = 'en-US';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event: unknown) => {
        const text = extractRecognitionText(event);
        if (text.length > 0) {
          this.silence?.reset();
          this.callbacks.onSpeech?.(text);
        }
      };
      recognition.onerror = (event: { error?: string; message?: string }) => {
        this.callbacks.onError?.(event.error ?? event.message ?? 'speech-recognition-error');
      };
      recognition.onstart = () => this.callbacks.onReady?.();
      recognition.start();
    } catch (error) {
      this.callbacks.onError?.(error instanceof Error ? error.message : 'start_failed');
    }
  }

  private getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
    if (this.options.getUserMedia) return this.options.getUserMedia(constraints);
    return navigator.mediaDevices.getUserMedia(constraints);
  }
}

/** Extracts the interim + final transcript text from a `SpeechRecognitionEvent`. */
export function extractRecognitionText(event: unknown): string {
  const results = (event as { results?: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }> })
    .results;
  if (!results) return '';
  let text = '';
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const chunk = (result?.[0]?.transcript ?? '').trim();
    if (chunk.length > 0) text = text.length > 0 ? `${text} ${chunk}` : chunk;
  }
  return text;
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

function describeGetUserMediaError(error: unknown): string {
  const name = (error as { name?: string })?.name ?? '';
  if (/NotAllowed|Permission/i.test(name)) {
    return 'دسترسی میکروفون رد شد. لطفاً از تنظیمات مرورگر اجازه دسترسی به میکروفون را بدهید.';
  }
  if (/NotFound|DevicesNotFound/i.test(name)) {
    return 'میکروفونی روی دستگاه پیدا نشد. لطفاً میکروفون را بررسی کنید.';
  }
  return 'امکان دسترسی به میکروفون وجود ندارد. لطفاً دسترسی مرورگر را بررسی کنید.';
}

function describeAudioGraphError(error: unknown): string {
  const name = (error as { name?: string })?.name ?? '';
  return name.length > 0
    ? `خطا در راه‌اندازی ضبط صدا (${name}).`
    : 'خطا در راه‌اندازی ضبط صدا. لطفاً دوباره تلاش کنید.';
}
