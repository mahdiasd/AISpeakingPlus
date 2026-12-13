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
  private readonly inflight = new Map<string, Promise<AudioBuffer>>();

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

  /** Fetches and decodes an audio URL into the in-memory buffer cache. */
  async preload(url: string): Promise<void> {
    if (!url) return;
    const fullUrl = this.resolveUrl(url);
    if (this.cache.has(fullUrl)) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    try {
      await this.loadBuffer(ctx, fullUrl);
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
      const buffer = await this.loadBuffer(ctx, fullUrl);
      if (playbackId !== this.playbackId) return;
      this.playDecoded(ctx, buffer, fullUrl, playbackId, onEnded);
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

  /** Releases the shared context. */
  dispose(): void {
    this.stop();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx?.close) void ctx.close().catch(() => {});
  }

  private playDecoded(
    ctx: PlaybackAudioContext,
    buffer: AudioBuffer,
    fullUrl: string,
    playbackId: number,
    onEnded?: () => void,
  ): void {
    if (playbackId !== this.playbackId) return;
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      (source as unknown as { connect: (d: unknown) => void }).connect(ctx.destination);
      source.onended = () => {
        // `stop()` also fires `ended` in browsers; only the still-active playback may report.
        if (playbackId !== this.playbackId) return;
        this.playing = false;
        this.source = null;
        onEnded?.();
      };
      this.source = source;
      source.start(0);
      this.playing = true;
    } catch {
      this.playFallback(fullUrl, playbackId, onEnded);
    }
  }

  private playFallback(fullUrl: string, playbackId: number, onEnded?: () => void): void {
    if (playbackId !== this.playbackId) return;
    const finish = () => {
      if (playbackId !== this.playbackId) return;
      this.playing = false;
      this.fallbackAudio = null;
      onEnded?.();
    };
    if (fullUrl) {
      try {
        const audio = new Audio();
        audio.setAttribute('playsinline', '');
        audio.setAttribute('webkit-playsinline', '');
        audio.src = fullUrl;
        this.fallbackAudio = audio;
        audio.onended = finish;
        audio.onerror = finish;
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
            finish,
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

  /** Returns the cached buffer, joining any in-flight download of the same URL. */
  private loadBuffer(ctx: PlaybackAudioContext, fullUrl: string): Promise<AudioBuffer> {
    const cached = this.cache.get(fullUrl);
    if (cached) return Promise.resolve(cached);
    const pending = this.inflight.get(fullUrl);
    if (pending) return pending;
    const request = this.fetchAndDecode(ctx, fullUrl)
      .then((buffer) => {
        this.putCache(fullUrl, buffer);
        return buffer;
      })
      .finally(() => {
        this.inflight.delete(fullUrl);
      });
    this.inflight.set(fullUrl, request);
    return request;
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
