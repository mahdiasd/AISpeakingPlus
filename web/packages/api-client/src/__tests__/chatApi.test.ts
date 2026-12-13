import { describe, expect, it, vi } from 'vitest';
import type { StageChatStreamEvent } from '@aispeaking/domain/models/chat';
import { ChatApi } from '../api/chatApi.js';
import type { StageChatRequestDto } from '../dto/chatDto.js';
import { HttpClient } from '../http/httpClient.js';

const request: StageChatRequestDto = { message: 'hi', history: [], userLevel: 'A1' };

/** Builds an SSE `Response` whose body streams the given raw chunk strings in order. */
function sseResponse(chunks: readonly string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

async function collect(events: AsyncGenerator<StageChatStreamEvent>): Promise<StageChatStreamEvent[]> {
  const out: StageChatStreamEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
}

describe('ChatApi.streamChatTurn', () => {
  it('parses chunk / text_done / done SSE frames using snake_case payload keys', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      sseResponse([
        ': keep-alive\n\n',
        'data: {"type":"chunk","delta":"Hel"}\n\n',
        'data: {"type":"chunk","delta":"lo"}\n\n',
        'data: {"type":"text_done","payload":{"message":"Hello","translated_message":"سلام","has_grammar_error":false,"corrected_sentence":null,"grammar_feedback_fa":"","objective_completed":true,"audio_url":null}}\n\n',
        'data: {"type":"done","payload":{"message":"Hello","translated_message":"سلام","has_grammar_error":true,"corrected_sentence":"Hello!","grammar_feedback_fa":"نکته","objective_completed":true,"audio_url":"/api/v2/tts/audio/a.wav"}}\n\n',
      ]),
    );
    const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock });

    const events = await collect(api.streamChatTurn('stage-1', request));

    expect(events[0]).toEqual({ type: 'connected' });
    expect(events[1]).toEqual({ type: 'chunk', delta: 'Hel' });
    expect(events[2]).toEqual({ type: 'chunk', delta: 'lo' });
    const textDone = events[3];
    expect(textDone).toEqual({
      type: 'text_done',
      payload: {
        message: 'Hello',
        translatedMessage: 'سلام',
        audioUrl: null,
        hasGrammarError: false,
        correctedSentence: null,
        grammarFeedbackFa: '',
        objectiveCompleted: true,
      },
    });
    const done = events[4];
    expect(done).toEqual({
      type: 'done',
      payload: {
        message: 'Hello',
        translatedMessage: 'سلام',
        audioUrl: '/api/v2/tts/audio/a.wav',
        hasGrammarError: true,
        correctedSentence: 'Hello!',
        grammarFeedbackFa: 'نکته',
        objectiveCompleted: true,
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v2/stages/stage-1/chat/stream',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Accept: 'text/event-stream' }),
      }),
    );
  });

  it('splits a frame arriving across two network reads', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      sseResponse(['data: {"type":"chunk","del', 'ta":"split"}\n\n']),
    );
    const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock });
    const events = await collect(api.streamChatTurn('stage-1', request));
    expect(events).toContainEqual({ type: 'chunk', delta: 'split' });
  });

  it('emits an error event on a non-OK response', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('nope', { status: 500 }));
    const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock });
    const events = await collect(api.streamChatTurn('stage-1', request));
    expect(events).toEqual([{ type: 'error', code: 500, message: 'خطا در ارتباط با سرور (500)' }]);
  });

  it('rethrows when the request is aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new DOMException('aborted', 'AbortError');
    });
    const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock });
    await expect(collect(api.streamChatTurn('stage-1', request, controller.signal))).rejects.toThrow();
  });

  it('invokes onUnauthorized and reports a 401 error so the UI can react', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('', { status: 401 }));
    const onUnauthorized = vi.fn();
    const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock, onUnauthorized });
    const events = await collect(api.streamChatTurn('stage-1', request));
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'error', code: 401 });
  });

  it('distinguishes 402 and 429 from the generic server error', async () => {
    const messages: string[] = [];
    for (const status of [402, 429, 500]) {
      const fetchMock = vi.fn<typeof fetch>(async () => new Response('', { status }));
      const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), { fetchImpl: fetchMock });
      const events = await collect(api.streamChatTurn('stage-1', request));
      const first = events[0];
      expect(first).toMatchObject({ type: 'error', code: status });
      messages.push(first?.type === 'error' ? first.message : '');
    }
    expect(new Set(messages).size).toBe(3);
  });

  describe('SSE idle watchdog', () => {
    it('emits a timeout error when the server goes silent mid-stream', async () => {
      vi.useFakeTimers();
      try {
        const encoder = new TextEncoder();
        const fetchMock = vi.fn<typeof fetch>(async (_url, init) => {
          const signal = (init as RequestInit).signal as AbortSignal;
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(encoder.encode('data: {"type":"chunk","delta":"Hi"}\n\n'));
              signal.addEventListener('abort', () => controller.error(new DOMException('aborted', 'AbortError')));
            },
          });
          return new Response(stream, { status: 200 });
        });
        const api = new ChatApi(new HttpClient({ fetchImpl: fetchMock }), {
          fetchImpl: fetchMock,
          sseIdleTimeoutMs: 5_000,
        });
        const collected = collect(api.streamChatTurn('stage-1', request));
        await vi.advanceTimersByTimeAsync(5_100);
        const events = await collected;
        expect(events).toContainEqual({ type: 'chunk', delta: 'Hi' });
        expect(events[events.length - 1]).toMatchObject({ type: 'error', code: 408 });
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('LLM-backed request timeouts', () => {
    function slowFetch(delayMs: number): typeof fetch {
      return vi.fn(
        (_url: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((resolve, reject) => {
            const timer = setTimeout(
              () =>
                resolve(
                  new Response(JSON.stringify({ data: { suggestion_en: 'ok', explanation_fa: 'x' } }), { status: 200 }),
                ),
              delayMs,
            );
            init?.signal?.addEventListener('abort', () => {
              clearTimeout(timer);
              reject(new DOMException('aborted', 'AbortError'));
            });
          }),
      ) as unknown as typeof fetch;
    }

    it('lets hint generation outlive the generic 15s HTTP timeout', async () => {
      vi.useFakeTimers();
      try {
        const fetchImpl = slowFetch(20_000);
        const api = new ChatApi(new HttpClient({ fetchImpl }), { fetchImpl });
        const pending = api.requestHint('stage-1', { history: [], userLevel: 'A1' } as never);
        await vi.advanceTimersByTimeAsync(20_100);
        const result = await pending;
        expect(result.ok).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
