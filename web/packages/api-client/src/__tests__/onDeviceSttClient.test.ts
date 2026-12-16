import { describe, expect, it, vi } from 'vitest';
import type { SttStreamEvent } from '@aispeaking/domain/models/stt';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { OnDeviceSttClient, pcm16ToFloat32 } from '../stt/onDeviceSttClient.js';
import { SttRepositoryImpl } from '../repositories/sttRepositoryImpl.js';

class FakeWorker {
  readonly posted: unknown[] = [];
  private readonly listeners = new Map<string, Set<(event: unknown) => void>>();

  addEventListener(type: string, cb: (event: unknown) => void): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(cb);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, cb: (event: unknown) => void): void {
    this.listeners.get(type)?.delete(cb);
  }

  postMessage(data: unknown): void {
    this.posted.push(data);
  }

  emit(type: string, data: unknown): void {
    for (const cb of this.listeners.get(type) ?? []) {
      cb({ data });
    }
  }
}

describe('OnDeviceSttClient', () => {
  it('converts PCM16 little-endian bytes to normalized Float32 samples', () => {
    const buf = new ArrayBuffer(6);
    const view = new DataView(buf);
    view.setInt16(0, -32768, true);
    view.setInt16(2, 0, true);
    view.setInt16(4, 32767, true);
    const floats = pcm16ToFloat32(new Uint8Array(buf));
    expect(floats[0]).toBeCloseTo(-1, 4);
    expect(floats[1]).toBe(0);
    expect(floats[2]).toBeCloseTo(1, 4);
  });

  it('buffers audio frames until worker is ready, streams partial chunks, and flushes final on stop', async () => {
    const worker = new FakeWorker();
    const progress = vi.fn();
    const client = new OnDeviceSttClient('/models/stt');

    const session = client.connect({
      keywords: 'coffee, espresso',
      onDownloadProgress: progress,
      workerFactory: () => worker as unknown as Worker,
    });

    // Audio sent before worker emits ready should be buffered
    session.sendFloatSamples?.(new Float32Array([0.1, -0.2]));
    expect(worker.posted).toEqual([
      { type: 'reset' },
      { type: 'init', baseUrl: '/models/stt' },
    ]);

    worker.emit('message', {
      type: 'download-progress',
      loadedBytes: 512,
      totalBytes: 1024,
    });
    expect(progress).toHaveBeenCalledWith(512, 1024);

    worker.emit('message', { type: 'ready' });
    // Buffered audio should now be flushed
    expect(worker.posted.some((m) => (m as { type: string }).type === 'audio')).toBe(true);

    worker.emit('message', {
      type: 'chunk',
      committed: 'hello',
      pending: 'world',
    });
    session.stop();
    worker.emit('message', { type: 'final', committed: 'world' });
    session.close();

    const events: SttStreamEvent[] = [];
    for await (const ev of session.events) {
      events.push(ev);
    }

    expect(events).toEqual([
      { type: 'ready', message: 'on_device_ready' },
      { type: 'partial', text: 'hello world' },
      { type: 'final', text: 'hello world' },
      { type: 'disconnected' },
    ]);
  });

  it('aborts the in-flight model download when the session is closed before it is ready', () => {
    const worker = new FakeWorker();
    const client = new OnDeviceSttClient('/models/stt');
    const session = client.connect({ workerFactory: () => worker as unknown as Worker });

    session.close();

    expect(worker.posted).toContainEqual({ type: 'abort-init' });
  });

  it('does not abort initialisation when closing an already-ready session', () => {
    const worker = new FakeWorker();
    const client = new OnDeviceSttClient('/models/stt');
    const session = client.connect({ workerFactory: () => worker as unknown as Worker });
    worker.emit('message', { type: 'ready' });

    session.close();

    expect(worker.posted).not.toContainEqual({ type: 'abort-init' });
  });

  it('emits an error event and closes cleanly when Worker is unavailable', async () => {
    const client = new OnDeviceSttClient('/models/stt');
    const session = client.connect({
      workerFactory: () => {
        throw new Error('Worker unsupported');
      },
    });

    const events: SttStreamEvent[] = [];
    for await (const ev of session.events) {
      events.push(ev);
    }
    expect(events).toEqual([{ type: 'error', message: 'Worker unsupported' }]);
  });
});

describe('SttRepositoryImpl', () => {
  it('defaults to ON_DEVICE and routes connect() to OnDeviceSttClient when selected', async () => {
    const storage = new MemoryStorageAdapter();
    const fakeConnect = vi.fn(() => ({
      events: { [Symbol.asyncIterator]: async function* () {} },
      sendAudioFrame: vi.fn(),
      stop: vi.fn(),
      close: vi.fn(),
    }));
    const onDeviceClient = { connect: fakeConnect } as unknown as OnDeviceSttClient;

    const repo = new SttRepositoryImpl(storage, onDeviceClient);
    expect(repo.getSelectedEngine()).toBe('ON_DEVICE');

    repo.connect({ keywords: 'airport' });
    expect(fakeConnect).toHaveBeenCalledWith({
      keywords: 'airport',
      onDownloadProgress: undefined,
    });
  });
});

describe('OnDeviceSttClient — worker lifecycle and backpressure', () => {
  it('terminates the shared worker on release and creates a fresh one afterwards', () => {
    const created: Array<{ terminate: ReturnType<typeof vi.fn> }> = [];
    class StubWorker {
      readonly terminate = vi.fn();
      constructor() {
        created.push(this);
      }
      addEventListener(): void {}
      removeEventListener(): void {}
      postMessage(): void {}
    }
    vi.stubGlobal('Worker', StubWorker);
    try {
      const client = new OnDeviceSttClient('/models/stt');
      const first = client.connect();
      first.close();
      expect(created).toHaveLength(1);

      client.releaseWorker();
      expect(created[0]?.terminate).toHaveBeenCalledTimes(1);

      client.connect().close();
      expect(created).toHaveLength(2); // the terminated worker is never reused
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('stops queueing audio when the worker falls behind real time and resumes after it catches up', () => {
    const worker = new FakeWorker();
    const client = new OnDeviceSttClient('/models/stt');
    const session = client.connect({ workerFactory: () => worker as unknown as Worker });
    worker.emit('message', { type: 'ready' });

    const oneSecond = () => new Float32Array(16000);
    for (let i = 0; i < 40; i += 1) session.sendFloatSamples?.(oneSecond());

    const audioMessages = () => worker.posted.filter((m) => (m as { type: string }).type === 'audio');
    // Bounded: far fewer than the 40 s that were captured.
    expect(audioMessages().length).toBeLessThanOrEqual(12);
    const queued = audioMessages().length;

    // Worker catches up on everything it has received.
    worker.emit('message', { type: 'audio-ack', samples: queued * 16000 });
    session.sendFloatSamples?.(oneSecond());
    expect(audioMessages().length).toBe(queued + 1);
  });

  it('forwards full origin baseUrl to the worker when configured for Capacitor', () => {
    const worker = new FakeWorker();
    const client = new OnDeviceSttClient('https://aispeaking.ir/models/stt');
    const session = client.connect({ workerFactory: () => worker as unknown as Worker });
    expect(worker.posted).toEqual([
      { type: 'reset' },
      { type: 'init', baseUrl: 'https://aispeaking.ir/models/stt' },
    ]);
    session.close();
  });
});
