import { describe, expect, it, vi } from 'vitest';
import { WebAudioPlaybackEngine, type PlaybackAudioContext } from '../audio/WebAudioPlaybackEngine.js';

class FakeBufferSource {
  buffer: unknown = null;
  onended: (() => void) | null = null;
  started = false;
  connect(): void {}
  disconnect(): void {}
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.started = false;
    // Real browsers fire `ended` after stop() too — the mock must simulate it.
    this.onended?.();
  }
}

class FakeAudioContext implements PlaybackAudioContext {
  state = 'running';
  readonly destination = {};
  readonly sources: FakeBufferSource[] = [];
  decodeAudioData = vi.fn(async () => ({ duration: 1 } as unknown as AudioBuffer));
  resume = vi.fn(async () => {});

  createBuffer(): AudioBuffer {
    return { length: 1 } as unknown as AudioBuffer;
  }

  createBufferSource(): AudioBufferSourceNode {
    const source = new FakeBufferSource();
    this.sources.push(source);
    return source as unknown as AudioBufferSourceNode;
  }
}

function audioResponse(): Response {
  return new Response(new ArrayBuffer(8), { status: 200 });
}

describe('WebAudioPlaybackEngine', () => {
  it('unlocks the AudioContext synchronously during a gesture (playing a silent buffer once)', () => {
    const ctx = new FakeAudioContext();
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx });
    engine.primeAudioPlayback();
    engine.primeAudioPlayback();
    expect(ctx.sources.length).toBe(1);
    expect(engine.unlocked).toBe(true);
  });

  it('preloads and decodes a URL into the in-memory cache exactly once', async () => {
    const ctx = new FakeAudioContext();
    const fetchMock = vi.fn<typeof fetch>(async () => audioResponse());
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: fetchMock });

    await engine.preload('/api/v2/tts/audio/a.wav');
    await engine.preload('/api/v2/tts/audio/a.wav');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(1);
  });

  it('reports playback completion and enforces single-active playback on stop', async () => {
    const ctx = new FakeAudioContext();
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
    const onEnded = vi.fn();

    await engine.play('http://host/audio.wav', onEnded);
    expect(engine.isPlaying()).toBe(true);

    const source = ctx.sources[ctx.sources.length - 1];
    source?.onended?.();
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(engine.isPlaying()).toBe(false);

    await engine.play('http://host/audio2.wav');
    engine.stop();
    expect(engine.isPlaying()).toBe(false);
  });
  it('does not report completion for a playback that was stopped (stop fires onended in browsers)', async () => {
    const ctx = new FakeAudioContext();
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
    const onEnded = vi.fn();

    await engine.play('http://host/a.wav', onEnded);
    engine.stop();

    expect(onEnded).not.toHaveBeenCalled();
  });

  it('ignores a late onended from a superseded playback and keeps the new one active', async () => {
    const ctx = new FakeAudioContext();
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
    const firstEnded = vi.fn();
    const secondEnded = vi.fn();

    await engine.play('http://host/a.wav', firstEnded);
    const firstSource = ctx.sources[ctx.sources.length - 1];
    await engine.play('http://host/b.wav', secondEnded);

    firstSource?.onended?.();

    expect(firstEnded).not.toHaveBeenCalled();
    expect(secondEnded).not.toHaveBeenCalled();
    expect(engine.isPlaying()).toBe(true);
  });

  it('shares one in-flight download between preload and play for the same URL', async () => {
    const ctx = new FakeAudioContext();
    const fetchMock = vi.fn<typeof fetch>(async () => audioResponse());
    const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: fetchMock });

    const preloading = engine.preload('http://host/a.wav');
    const playing = engine.play('http://host/a.wav');
    await Promise.all([preloading, playing]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(1);
  });

  describe('HTMLAudioElement fallback', () => {
    class FakeAudio {
      static instances: FakeAudio[] = [];
      static playResult: 'resolve' | 'reject' = 'resolve';
      src = '';
      paused = true;
      ended = false;
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        FakeAudio.instances.push(this);
      }
      setAttribute(): void {}
      pause(): void {
        this.paused = true;
      }
      play(): Promise<void> {
        return FakeAudio.playResult === 'resolve'
          ? Promise.resolve()
          : Promise.reject(new Error('NotAllowedError'));
      }
    }

    function useFakeAudio(): void {
      FakeAudio.instances = [];
      FakeAudio.playResult = 'resolve';
      vi.stubGlobal('Audio', FakeAudio);
    }

    it('falls back to the original URL (not the site root) when buffered playback throws', async () => {
      useFakeAudio();
      const ctx = new FakeAudioContext();
      ctx.createBufferSource = () => {
        throw new Error('boom');
      };
      const engine = new WebAudioPlaybackEngine({
        audioContextFactory: () => ctx,
        fetchImpl: async () => audioResponse(),
        resolveUrl: (url) => `https://cdn.test${url}`,
      });

      await engine.play('/api/v2/tts/audio/a.wav');

      expect(FakeAudio.instances).toHaveLength(1);
      expect(FakeAudio.instances[0]?.src).toBe('https://cdn.test/api/v2/tts/audio/a.wav');
      vi.unstubAllGlobals();
    });

    it('reports completion when the fallback element errors', async () => {
      useFakeAudio();
      const ctx = new FakeAudioContext();
      ctx.decodeAudioData = vi.fn(async () => {
        throw new Error('decode');
      });
      const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
      const onEnded = vi.fn();

      await engine.play('http://host/a.wav', onEnded);
      FakeAudio.instances[0]?.onerror?.();

      expect(onEnded).toHaveBeenCalledTimes(1);
      expect(engine.isPlaying()).toBe(false);
      vi.unstubAllGlobals();
    });

    it('reports completion when fallback play() is rejected by the browser', async () => {
      useFakeAudio();
      FakeAudio.playResult = 'reject';
      const ctx = new FakeAudioContext();
      ctx.decodeAudioData = vi.fn(async () => {
        throw new Error('decode');
      });
      const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
      const onEnded = vi.fn();

      await engine.play('http://host/a.wav', onEnded);
      await Promise.resolve();
      await Promise.resolve();

      expect(onEnded).toHaveBeenCalledTimes(1);
      vi.unstubAllGlobals();
    });

    it('does not report completion for a stopped fallback playback', async () => {
      useFakeAudio();
      const ctx = new FakeAudioContext();
      ctx.decodeAudioData = vi.fn(async () => {
        throw new Error('decode');
      });
      const engine = new WebAudioPlaybackEngine({ audioContextFactory: () => ctx, fetchImpl: async () => audioResponse() });
      const onEnded = vi.fn();

      await engine.play('http://host/a.wav', onEnded);
      engine.stop();
      FakeAudio.instances[0]?.onended?.();

      expect(onEnded).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });
  });
});
