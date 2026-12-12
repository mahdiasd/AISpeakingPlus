/**
 * 2026 Apple Liquid Glass TTS playback engine.
 *
 * Ports the shared `AudioContext` strategy from the Compose `WebAudioBridge` +
 * `index.html`: synchronous gesture unlocking for iOS WebKit, in-memory decoded buffer
 * preloading, `AudioBufferSourceNode` playback with an `HTMLAudioElement`
 * (`playsinline`) fallback, and single-active-playback enforcement.
 */

/** Minimal subset of `AudioContext` used by the engine (keeps the adapter testable). */
export interface PlaybackAudioContext {
  state: string;
  readonly destination: unknown;
  resume(): Promise<void>;
  createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer;
  createBufferSource(): AudioBufferSourceNode;
  decodeAudioData(data: ArrayBuffer): Promise<AudioBuffer>;
  close?(): Promise<void>;
}

export interface WebAudioPlaybackEngineOptions {
  /** Overrides AudioContext construction (defaults to the browser `AudioContext`). */
  readonly audioContextFactory?: () => PlaybackAudioContext;
  readonly fetchImpl?: typeof fetch;
  /** Qualifies relative server paths against the runtime origin. */
  readonly resolveUrl?: (url: string) => string;
  /** Maximum decoded buffers to keep in memory. */
  readonly maxCacheEntries?: number;
}

const GESTURE_EVENTS = ['touchstart', 'touchend', 'click', 'mousedown', 'keydown'] as const;
const DEFAULT_MAX_CACHE = 24;

function defaultAudioContextFactory(): PlaybackAudioContext {
  const Ctor =
    (globalThis as unknown as { AudioContext?: new () => AudioContext }).AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: new () => AudioContext }).webkitAudioContext;
  if (!Ctor) throw new Error('AudioContext is unavailable');
  return new Ctor() as unknown as PlaybackAudioContext;
}

/** Single-instance TTS playback engine with buffered decoding + iOS unlock priming. */
export class WebAudioPlaybackEngine {
  private readonly options: WebAudioPlaybackEngineOptions;
  private ctx: PlaybackAudioContext | null = null;
  private readonly cache = new Map<string, AudioBuffer>();
  private source: AudioBufferSourceNode | null = null;
  private fallbackAudio: HTMLAudioElement | null = null;
  private playbackId = 0;
  private playing = false;
  private isUnlocked = false;
  private gestureHandler: (() => void) | null = null;

  constructor(options: WebAudioPlaybackEngineOptions = {}) {
    this.options = options;
  }

  /** Synchronously resumes the shared context and plays a silent 1-sample buffer once. */
  primeAudioPlayback(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.isUnlocked) return;
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      (source as unknown as { connect: (d: unknown) => void }).connect(ctx.destination);
      source.start(0);
      this.isUnlocked = true;
    } catch {
      // ignore — unlock is best-effort
    }
  }

  /** Attaches passive global gesture listeners that keep the context unlocked. */
  attachGestureUnlock(target: EventTarget = document): void {
    if (this.gestureHandler) return;
    this.gestureHandler = () => this.primeAudioPlayback();
    for (const event of GESTURE_EVENTS) {
      target.addEventListener(event, this.gestureHandler, { passive: true, capture: true });
    }
  }

  /** Removes the gesture listeners registered by {@link attachGestureUnlock}. */
  detachGestureUnlock(target: EventTarget = document): void {
    if (!this.gestureHandler) return;
    for (const event of GESTURE_EVENTS) {
      target.removeEventListener(event, this.gestureHandler, { capture: true });
    }
    this.gestureHandler = null;
  }

  /** Fetches and decodes an audio URL into the in-memory buffer cache. */
  async preload(url: string): Promise<void> {
    if (!url) return;
    const fullUrl = this.resolveUrl(url);
    if (this.cache.has(fullUrl)) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    try {
      const buffer = await this.fetchAndDecode(ctx, fullUrl);
      this.putCache(fullUrl, buffer);
    } catch {
      // preload is best-effort
    }
  }

  /** Plays an audio URL, enforcing single-active playback. */
  async play(url: string, onEnded?: () => void): Promise<void> {
    if (!url) {
      this.stop();
      return;
    }
    this.primeAudioPlayback();

    const fullUrl = this.resolveUrl(url);
    this.stop();
    const playbackId = ++this.playbackId;
    this.playing = true;

    const ctx = this.getOrCreateContext();
    if (!ctx) {
      this.playFallback(fullUrl, playbackId, onEnded);
      return;
    }

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (playbackId !== this.playbackId) return;
      const buffer = this.cache.get(fullUrl) ?? (await this.fetchAndDecode(ctx, fullUrl));
      if (playbackId !== this.playbackId) return;
      this.putCache(fullUrl, buffer);
      this.playDecoded(ctx, buffer, playbackId, onEnded);
    } catch {
      if (playbackId !== this.playbackId) return;
      this.playFallback(fullUrl, playbackId, onEnded);
    }
  }

  /** Stops any active playback immediately. */
  stop(): void {
    this.playbackId += 1;
    this.playing = false;
    if (this.source) {
      try {
        this.source.stop(0);
        this.source.disconnect();
      } catch {
        // ignore
      }
      this.source = null;
    }
    if (this.fallbackAudio) {
      try {
        this.fallbackAudio.pause();
        this.fallbackAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.fallbackAudio = null;
    }
  }

  /** Whether audio is currently playing. */
  isPlaying(): boolean {
    if (this.playing) return true;
    return this.fallbackAudio !== null && !this.fallbackAudio.paused && !this.fallbackAudio.ended;
  }

  /** Whether the shared context has been unlocked by a user gesture. */
  get unlocked(): boolean {
    return this.isUnlocked;
  }

  /** Releases the shared context and listeners. */
  dispose(): void {
    this.detachGestureUnlock();
    this.stop();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx?.close) void ctx.close().catch(() => {});
  }

  private playDecoded(
    ctx: PlaybackAudioContext,
    buffer: AudioBuffer,
    playbackId: number,
    onEnded?: () => void,
  ): void {
    if (playbackId !== this.playbackId) return;
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      (source as unknown as { connect: (d: unknown) => void }).connect(ctx.destination);
      source.onended = () => {
        if (playbackId === this.playbackId) {
          this.playing = false;
          this.source = null;
        }
        onEnded?.();
      };
      this.source = source;
      source.start(0);
      this.playing = true;
    } catch {
      this.playFallback(this.resolveUrl(''), playbackId, onEnded);
    }
  }

  private playFallback(fullUrl: string, playbackId: number, onEnded?: () => void): void {
    if (playbackId !== this.playbackId) return;
    if (fullUrl) {
      try {
        const audio = new Audio();
        audio.setAttribute('playsinline', '');
        audio.setAttribute('webkit-playsinline', '');
        audio.src = fullUrl;
        this.fallbackAudio = audio;
        audio.onended = () => {
          if (playbackId === this.playbackId) {
            this.playing = false;
            this.fallbackAudio = null;
          }
          onEnded?.();
        };
        audio.onerror = () => {
          if (playbackId === this.playbackId) {
            this.playing = false;
            this.fallbackAudio = null;
          }
        };
        const promise = audio.play();
        if (promise && typeof promise.then === 'function') {
          void promise.then(
            () => {
              if (playbackId === this.playbackId) {
                this.playing = true;
              } else {
                try {
                  audio.pause();
                  audio.currentTime = 0;
                } catch {
                  // ignore
                }
              }
            },
            () => {
              if (playbackId === this.playbackId) {
                this.playing = false;
                this.fallbackAudio = null;
              }
            },
          );
        }
        return;
      } catch {
        // fall through to completion
      }
    }
    this.playing = false;
    onEnded?.();
  }

  private async fetchAndDecode(ctx: PlaybackAudioContext, fullUrl: string): Promise<AudioBuffer> {
    const fetchImpl = this.options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    const response = await fetchImpl(fullUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const arrayBuffer = await response.arrayBuffer();
    return ctx.decodeAudioData(arrayBuffer);
  }

  private getOrCreateContext(): PlaybackAudioContext | null {
    if (this.ctx && this.ctx.state !== 'closed') return this.ctx;
    try {
      const factory = this.options.audioContextFactory ?? defaultAudioContextFactory;
      this.ctx = factory();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  private resolveUrl(url: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (this.options.resolveUrl) return this.options.resolveUrl(url);
    const origin = typeof globalThis.location !== 'undefined' ? globalThis.location.origin : '';
    const normalized = url.startsWith('/') ? url : `/${url}`;
    return `${origin}${normalized}`;
  }

  private putCache(key: string, buffer: AudioBuffer): void {
    const max = this.options.maxCacheEntries ?? DEFAULT_MAX_CACHE;
    if (this.cache.size >= max && !this.cache.has(key)) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, buffer);
  }
}
