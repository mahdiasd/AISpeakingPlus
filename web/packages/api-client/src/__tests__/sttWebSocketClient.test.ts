import { describe, expect, it } from 'vitest';
import type { SttStreamEvent } from '@aispeaking/domain/models/stt';
import { STT_PRECONNECT_BUFFER_LIMIT, SttWebSocketClient } from '../ws/sttWebSocketClient.js';

/** Minimal in-memory WebSocket double capturing outbound frames. */
class FakeWebSocket {
  static readonly instances: FakeWebSocket[] = [];
  readyState = 0;
  binaryType = '';
  readonly sent: unknown[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: unknown): void {
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3;
    this.onclose?.();
  }

  open(): void {
    this.readyState = 1;
    this.onopen?.();
  }

  emit(data: unknown): void {
    this.onmessage?.({ data } as MessageEvent);
  }
}

function makeClient(): { client: SttWebSocketClient; socket: () => FakeWebSocket } {
  FakeWebSocket.instances.length = 0;
  const client = new SttWebSocketClient({
    buildSocketUrl: () => 'ws://test/api/v2/stt/live?token=abc',
    webSocketFactory: (url) => new FakeWebSocket(url) as unknown as WebSocket,
  });
  return { client, socket: () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1]! };
}

async function take(iterable: AsyncIterable<SttStreamEvent>, count: number): Promise<SttStreamEvent[]> {
  const out: SttStreamEvent[] = [];
  const iterator = iterable[Symbol.asyncIterator]();
  for (let i = 0; i < count; i += 1) {
    const next = await iterator.next();
    if (next.done) break;
    out.push(next.value);
  }
  return out;
}

describe('SttWebSocketClient', () => {
  it('buffers up to 60 pre-connect frames and flushes them on socket open', () => {
    const { client, socket } = makeClient();
    const session = client.connect();
    const frames = Array.from({ length: 70 }, () => new Uint8Array([1, 2, 3]));

    for (const frame of frames) session.sendAudioFrame(frame);
    expect(socket().sent).toHaveLength(0);

    socket().open();
    expect(socket().sent).toHaveLength(STT_PRECONNECT_BUFFER_LIMIT);
  });

  it('sends frames immediately once the socket is open', () => {
    const { client, socket } = makeClient();
    const session = client.connect();
    socket().open();
    session.sendAudioFrame(new Uint8Array([9]));
    expect(socket().sent).toHaveLength(1);
  });

  it('maps ready/partial/final/error server frames into domain events', async () => {
    const { client, socket } = makeClient();
    const session = client.connect();

    const pending = take(session.events, 4);
    socket().emit(JSON.stringify({ type: 'ready', message: 'ok' }));
    socket().emit(JSON.stringify({ type: 'partial', text: 'hel' }));
    socket().emit(JSON.stringify({ type: 'final', text: 'hello' }));
    socket().emit(JSON.stringify({ type: 'error', message: 'server_busy' }));

    expect(await pending).toEqual([
      { type: 'ready', message: 'ok' },
      { type: 'partial', text: 'hel' },
      { type: 'final', text: 'hello' },
      { type: 'error', message: 'server_busy' },
    ]);
  });

  it('sends a JSON stop control frame and emits disconnected on close', async () => {
    const { client, socket } = makeClient();
    const session = client.connect();
    socket().open();

    session.stop();
    expect(socket().sent).toContainEqual(JSON.stringify({ type: 'stop' }));

    const pending = take(session.events, 1);
    socket().close();
    expect(await pending).toEqual([{ type: 'disconnected' }]);
  });
});
