import type { SttStreamEvent } from '@aispeaking/domain/models/stt';
import type { SttSession } from '@aispeaking/domain/repositories/sttRepository';
import { AsyncEventQueue } from './asyncEventQueue.js';

export interface OnDeviceSttClientOptions {
  /** Base path where `/cactus/v4.2.2/` and `/whistle/v1/` are hosted (default `/models/stt`). */
  readonly baseUrl?: string;
  /** BCP-47 language code for Whistle (default `'en'`). */
  readonly language?: string;
  /** Optional comma-separated stage keywords for Whistle keyword biasing. */
  readonly keywords?: string | null;
  /** Download progress callback for the initial ~18.4 MB model fetch. */
  readonly onDownloadProgress?: (loadedBytes: number, totalBytes: number) => void;
  /** Injectable worker factory for unit tests. */
  readonly workerFactory?: () => Worker;
}

type WorkerOutMessage =
  | { readonly type: 'ready' }
  | { readonly type: 'audio-ack'; readonly samples: number }
  | { readonly type: 'download-progress'; readonly loadedBytes: number; readonly totalBytes: number }
  | { readonly type: 'chunk'; readonly committed: string; readonly pending: string }
  | { readonly type: 'final'; readonly committed: string }
  | { readonly type: 'error'; readonly message: string };

/** 16 kHz mono: audio the worker has been sent but not yet processed is capped at this many samples (~8 s). */
const MAX_UNPROCESSED_SAMPLES = 16000 * 8;

/** Converts little-endian signed PCM16 bytes to normalized [-1, 1] Float32 samples. */
export function pcm16ToFloat32(pcmBytes: Uint8Array): Float32Array {
  const sampleCount = Math.floor(pcmBytes.byteLength / 2);
  const output = new Float32Array(sampleCount);
  const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, pcmBytes.byteLength);
  for (let i = 0; i < sampleCount; i += 1) {
    const sample = view.getInt16(i * 2, true);
    output[i] = sample < 0 ? sample / 0x8000 : sample / 0x7fff;
  }
  return output;
}

/**
 * On-device STT session backed by a persistent-cached Cactus Whistle Web Worker.
 */
export class OnDeviceSttClient {
  private sharedWorker: Worker | null = null;

  constructor(private readonly defaultBaseUrl = '/models/stt') {}

  /** Checks whether all Cactus WASM + Whistle model assets are already persisted in Cache API. */
  async isCached(): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
      const cache = await caches.open('aispeaking-stt-cactus-v4.2.2');
      const normalized = this.defaultBaseUrl.replace(/\/+$/, '');
      const required = [
        `${normalized}/cactus/v4.2.2/cactus.js`,
        `${normalized}/cactus/v4.2.2/cactus.wasm`,
        `${normalized}/whistle/v1/whistle.cact`,
      ];
      const matches = await Promise.all(required.map((url) => cache.match(url)));
      return matches.every(Boolean);
    } catch {
      return false;
    }
  }

  connect(options: OnDeviceSttClientOptions = {}): SttSession {
    const queue = new AsyncEventQueue<SttStreamEvent>();
    const language = options.language ?? 'en';
    const keywords = options.keywords ?? null;
    const baseUrl = options.baseUrl ?? this.defaultBaseUrl;

    let worker: Worker;
    try {
      worker = this.getOrCreateWorker(options.workerFactory);
    } catch (error) {
      const message = error instanceof Error
        ? error.name && error.name !== 'Error'
          ? `${error.name}: ${error.message}`
          : error.message
        : `راه‌اندازی موتور آفلاین ممکن نشد: ${String(error)}`;
      queue.push({ type: 'error', message });
      queue.close();
      return {
        events: queue,
        sendAudioFrame: () => {},
        sendFloatSamples: () => {},
        stop: () => {},
        close: () => {},
      };
    }

    let closed = false;
    let ready = false;
    let committedSoFar = '';
    const pendingFloatFrames: Float32Array[] = [];

    // Inference runs synchronously inside the worker; if it is slower than real time its message queue
    // would grow without bound. The worker acknowledges processed samples, and frames beyond the cap
    // are dropped (the user is far behind anyway) instead of piling up memory and latency.
    let unprocessedSamples = 0;

    const postAudio = (samples: Float32Array) => {
      if (closed) return;
      if (!ready) {
        if (pendingFloatFrames.length >= 60) pendingFloatFrames.shift();
        pendingFloatFrames.push(samples);
        return;
      }
      if (unprocessedSamples + samples.length > MAX_UNPROCESSED_SAMPLES) return;
      unprocessedSamples += samples.length;
      const copy = new Float32Array(samples);
      worker.postMessage(
        { type: 'audio', samples: copy, language, keywords },
        [copy.buffer],
      );
    };

    const handleMessage = (event: MessageEvent<WorkerOutMessage>) => {
      if (closed) return;
      const msg = event.data;
      switch (msg.type) {
        case 'download-progress':
          options.onDownloadProgress?.(msg.loadedBytes, msg.totalBytes);
          break;
        case 'ready':
          ready = true;
          queue.push({ type: 'ready', message: 'on_device_ready' });
          while (pendingFloatFrames.length > 0) {
            const frame = pendingFloatFrames.shift();
            if (frame) postAudio(frame);
          }
          break;
        case 'audio-ack':
          unprocessedSamples = Math.max(0, unprocessedSamples - msg.samples);
          break;
        case 'chunk': {
          if (msg.committed.trim()) {
            committedSoFar = [committedSoFar, msg.committed.trim()]
              .filter(Boolean)
              .join(' ');
          }
          const combined = [committedSoFar, msg.pending.trim()]
            .filter(Boolean)
            .join(' ');
          if (combined) {
            queue.push({ type: 'partial', text: combined });
          }
          break;
        }
        case 'final': {
          unprocessedSamples = 0;
          const finalText = [committedSoFar, msg.committed.trim()]
            .filter(Boolean)
            .join(' ');
          committedSoFar = '';
          queue.push({ type: 'final', text: finalText });
          break;
        }
        case 'error':
          queue.push({ type: 'error', message: msg.message });
          break;
      }
    };

    const handleError = (event: ErrorEvent) => {
      if (closed) return;
      const detail = [
        event.message,
        event.error instanceof Error ? `${event.error.name}: ${event.error.message}` : '',
        event.filename ? `@ ${event.filename}:${event.lineno}:${event.colno}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      queue.push({
        type: 'error',
        message: detail || 'خطا در پردازشگر صوتی آفلاین (Worker ErrorEvent).',
      });
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ type: 'reset' });
    worker.postMessage({ type: 'init', baseUrl });

    return {
      events: queue,
      sendAudioFrame(frame: Uint8Array) {
        postAudio(pcm16ToFloat32(frame));
      },
      sendFloatSamples(samples: Float32Array) {
        postAudio(samples);
      },
      stop() {
        if (closed) return;
        worker.postMessage({ type: 'stop', language, keywords });
      },
      close() {
        if (closed) return;
        closed = true;
        // Closing before the model is ready abandons the (potentially large) download.
        if (!ready) worker.postMessage({ type: 'abort-init' });
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        worker.postMessage({ type: 'reset' });
        queue.push({ type: 'disconnected' });
        queue.close();
      },
    };
  }

  /**
   * Terminates the shared inference worker, freeing its WASM heap and the in-memory model copy.
   * Persisted model files stay in the Cache API, so the next session only pays a local reload.
   */
  releaseWorker(): void {
    const worker = this.sharedWorker;
    this.sharedWorker = null;
    worker?.terminate();
  }

  private getOrCreateWorker(workerFactory?: () => Worker): Worker {
    if (workerFactory) {
      return workerFactory();
    }
    if (!this.sharedWorker) {
      if (typeof Worker === 'undefined') {
        throw new Error('Web Workers are not supported in this environment');
      }
      this.sharedWorker = new Worker(
        new URL('./cactusStt.worker.ts', import.meta.url),
        { type: 'module' },
      );
    }
    return this.sharedWorker;
  }
}
