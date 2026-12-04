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
    expect(events).toEqual([{ type: 'error', message: 'خطا در ارتباط با سرور (500)' }]);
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
});
