import type { SttStreamEvent } from '@aispeaking/domain/models/stt';
import type { SttSession } from '@aispeaking/domain/repositories/sttRepository';

/** Maximum number of PCM16 frames buffered while the socket is still connecting. */
export const STT_PRECONNECT_BUFFER_LIMIT = 60;

export interface SttWebSocketClientOptions {
  /** Resolves the fully-qualified `ws://` / `wss://` URL (with `?token=` when authed). */
  readonly buildSocketUrl: () => string;
  /** Injectabe WebSocket constructor (tests). Defaults to the global `WebSocket`. */
  readonly webSocketFactory?: (url: string) => WebSocket;
  /** Overrides the pre-connect buffer capacity (defaults to 60). */
  readonly maxBufferedChunks?: number;
}

/**
 * Real-time STT WebSocket client mirroring `SttWebSocketClient.kt`:
 * - Buffers up to 60 outbound PCM16 frames while `CONNECTING`, flushing on open/`ready`.
 * - Sends mono-16kHz little-endian PCM16 binary frames.
 * - Sends `{"type":"stop"}` on stop so the server flushes its final transcript.
 * - Merges JSON `ready`/`partial`/`final`/`error` frames and socket close into one async
 *   event stream.
 */
export class SttWebSocketClient {
  constructor(private readonly options: SttWebSocketClientOptions) {}

  /** Opens a new live session. */
  connect(): SttSession {
    const queue = new AsyncEventQueue<SttStreamEvent>();
    const limit = this.options.maxBufferedChunks ?? STT_PRECONNECT_BUFFER_LIMIT;
    const buffered: Uint8Array[] = [];
    let ready = false;
    let socket: WebSocket | null = null;
    let closed = false;

    try {
      const factory =
        this.options.webSocketFactory ?? ((url: string) => new WebSocket(url));
      socket = factory(this.options.buildSocketUrl());
      socket.binaryType = 'arraybuffer';
    } catch {
      queue.push({ type: 'error', message: 'اتصال به سرور صوتی ممکن نشد.' });
      queue.close();
      return {
        events: queue,
        sendAudioFrame: () => {},
        stop: () => {},
        close: () => {},
      };
    }

    const activeSocket = socket;

    const flushBuffered = () => {
      if (ready) return;
      ready = true;
      while (buffered.length > 0) {
        const frame = buffered.shift();
        if (frame) safeSend(activeSocket, frame);
      }
    };

    activeSocket.onopen = () => flushBuffered();

    activeSocket.onmessage = (event: MessageEvent) => {
      const streamEvent = decodeServerMessage(event.data);
      if (!streamEvent) return;
      if (streamEvent.type === 'ready') flushBuffered();
      queue.push(streamEvent);
    };

    activeSocket.onerror = () => {
      // The browser follows up with onclose; keep the stream alive until then.
    };

    activeSocket.onclose = () => {
      if (closed) return;
      closed = true;
      queue.push({ type: 'disconnected' });
      queue.close();
    };

    return {
      events: queue,
      sendAudioFrame(frame: Uint8Array) {
        if (ready && activeSocket.readyState === 1) {
          safeSend(activeSocket, frame);
          return;
        }
        if (buffered.length >= limit) buffered.shift();
        buffered.push(frame);
      },
      stop() {
        if (activeSocket.readyState === 1) {
          try {
            activeSocket.send(JSON.stringify({ type: 'stop' }));
          } catch {
            // socket already closing
          }
        }
      },
      close() {
        if (closed) return;
        closed = true;
        try {
          activeSocket.close();
        } catch {
          // ignore
        }
        queue.close();
      },
    };
  }
}

/** Sends a binary frame, swallowing transport errors (the socket may be mid-close). */
function safeSend(socket: WebSocket, frame: Uint8Array): void {
  try {
    socket.send(frame);
  } catch {
    // ignore
  }
}

/** Decodes a JSON text frame from the server into a domain stream event. */
function decodeServerMessage(data: unknown): SttStreamEvent | null {
  if (typeof data !== 'string') return null;
  let parsed: { type?: string; text?: string; message?: string };
  try {
    parsed = JSON.parse(data) as { type?: string; text?: string; message?: string };
  } catch {
    return null;
  }
  switch (parsed.type) {
    case 'ready':
      return { type: 'ready', message: parsed.message ?? '' };
    case 'partial':
      return { type: 'partial', text: parsed.text ?? '' };
    case 'final':
      return { type: 'final', text: parsed.text ?? '' };
    case 'error':
      return { type: 'error', message: parsed.message ?? '' };
    default:
      return null;
  }
}

/** Push-based async queue implementing {@link SttSession.events}. */
export class AsyncEventQueue<T> implements AsyncIterable<T> {
  private readonly values: T[] = [];
  private readonly resolvers: ((result: IteratorResult<T>) => void)[] = [];
  private isDone = false;

  push(value: T): void {
    if (this.isDone) return;
    const resolver = this.resolvers.shift();
    if (resolver) {
      resolver({ value, done: false });
    } else {
      this.values.push(value);
    }
  }

  close(): void {
    if (this.isDone) return;
    this.isDone = true;
    for (const resolver of this.resolvers.splice(0)) {
      resolver({ value: undefined as never, done: true });
    }
  }

  [Symbol.asyncIterator](): AsyncIterator<T> {
    return {
      next: (): Promise<IteratorResult<T>> => {
        const buffered = this.values.shift();
        if (buffered !== undefined) {
          return Promise.resolve({ value: buffered, done: false });
        }
        if (this.isDone) {
          return Promise.resolve({ value: undefined as never, done: true });
        }
        return new Promise<IteratorResult<T>>((resolve) => {
          this.resolvers.push(resolve);
        });
      },
    };
  }
}
