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
  }
}

class FakeAudioContext implements PlaybackAudioContext {
  state = 'running';
  readonly destination = {};
  readonly sources: FakeBufferSource[] = [];
  readonly decodeAudioData = vi.fn(async () => ({ duration: 1 } as unknown as AudioBuffer));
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
});
