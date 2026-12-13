import { describe, expect, it, vi } from 'vitest';
import { LeitnerApi } from '../api/leitnerApi.js';
import { HttpClient } from '../http/httpClient.js';
import { LeitnerRepositoryImpl } from '../repositories/leitnerRepositoryImpl.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function rawCard(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'card-1',
    userId: 'user-1',
    lexiconId: null,
    customWord: 'perseverance',
    customMeaning: 'پشتکار',
    customExample: null,
    customAudioUrl: null,
    boxNumber: 1,
    reviewCount: 0,
    lastReviewedAt: null,
    nextReviewAt: '2026-12-03T00:00:00Z',
    createdAt: '2026-12-03T00:00:00Z',
    headword: 'perseverance',
    phonetic: '/ˌpɜːsəˈvɪərəns/',
    partOfSpeech: 'noun',
    meaningFa: 'پشتکار',
    exampleEn: 'Success requires perseverance.',
    exampleFa: null,
    audioUrl: '/api/v2/tts/speak?text=perseverance',
    ...overrides,
  };
}

function makeRepo(fetchMock: typeof fetch): LeitnerRepositoryImpl {
  return new LeitnerRepositoryImpl(new LeitnerApi(new HttpClient({ fetchImpl: fetchMock })));
}

describe('LeitnerRepositoryImpl', () => {
  it('maps stats and derives per-box counts from string keys', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: { totalCards: 12, dueCards: 4, boxCounts: { '1': 3, '2': 9 } } }),
    );
    const repo = makeRepo(fetchMock);

    const result = await repo.getStats();

    expect(result.ok && result.data.totalCards).toBe(12);
    expect(result.ok && result.data.dueCards).toBe(4);
    expect(result.ok && result.data.boxCounts[1]).toBe(3);
    expect(result.ok && result.data.boxCounts[2]).toBe(9);
    expect(fetchMock).toHaveBeenCalledWith('/api/v2/leitner/stats', expect.anything());
  });

  it('lists cards with box + dueOnly query params and maps them to domain cards', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: [rawCard()] }));
    const repo = makeRepo(fetchMock);

    const result = await repo.getCards({ box: 2, dueOnly: true });

    const [calledUrl] = fetchMock.mock.calls[0] as unknown as [string];
    expect(calledUrl).toBe('/api/v2/leitner/cards?box=2&dueOnly=true');
    expect(result.ok && result.data).toHaveLength(1);
    expect(result.ok && result.data[0]?.headword).toBe('perseverance');
    expect(result.ok && result.data[0]?.boxNumber).toBe(1);
  });

  it('omits the query string when no filters are supplied', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: [] }));
    const repo = makeRepo(fetchMock);

    await repo.getCards();

    const [calledUrl] = fetchMock.mock.calls[0] as unknown as [string];
    expect(calledUrl).toBe('/api/v2/leitner/cards');
  });

  it('adds a custom card via POST with the trimmed body', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: rawCard({ boxNumber: 1 }) }));
    const repo = makeRepo(fetchMock);

    const result = await repo.addCard({
      customWord: 'perseverance',
      customMeaning: 'پشتکار',
      customExample: null,
      lexiconId: null,
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      customWord: 'perseverance',
      customMeaning: 'پشتکار',
      customExample: null,
      lexiconId: null,
    });
    expect(result.ok && result.data.boxNumber).toBe(1);
  });

  it('review via POST sends cardId + remembered and maps the promoted card', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: rawCard({ boxNumber: 2, reviewCount: 1 }) }),
    );
    const repo = makeRepo(fetchMock);

    const result = await repo.reviewCard('card-1', true);

    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe('/api/v2/leitner/review');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ cardId: 'card-1', remembered: true });
    expect(result.ok && result.data.boxNumber).toBe(2);
  });

  it('deletes a card with the DELETE verb and unwraps the boolean result', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ data: true }));
    const repo = makeRepo(fetchMock);

    const result = await repo.deleteCard('card-1');

    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe('/api/v2/leitner/cards/card-1');
    expect(init.method).toBe('DELETE');
    await expect(result.ok && result.data).toBe(true);
  });

  it('reads and writes the daily reminder, formatting hour/minute to HH:mm', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
      const method = (init as RequestInit | undefined)?.method ?? 'GET';
      if (method === 'POST') {
        const body = JSON.parse(String((init as RequestInit).body)) as {
          reminderTime: string;
          enabled: boolean;
        };
        return jsonResponse({ data: { reminderTime: body.reminderTime, enabled: body.enabled } });
      }
      expect(String(url)).toBe('/api/v2/leitner/reminder-time');
      return jsonResponse({ data: { reminderTime: '20:30', enabled: true } });
    });
    const repo = makeRepo(fetchMock);

    const read = await repo.getReminderTime();
    expect(read.ok && read.data).toEqual({ reminderTime: '20:30', enabled: true });

    const write = await repo.setReminderTime({ hour: 21, minute: 5, enabled: false });
    expect(write.ok && write.data).toEqual({ reminderTime: '21:05', enabled: false });

    const postCall = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST');
    expect(postCall).toBeDefined();
    expect(JSON.parse(String((postCall?.[1] as RequestInit).body))).toEqual({
      reminderTime: '21:05',
      hour: 21,
      minute: 5,
      enabled: false,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  });

  it('surfaces server errors as an AppError result', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'Authentication required', errorCode: 401 }, 401),
    );
    const repo = makeRepo(fetchMock);

    const result = await repo.getStats();

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe('UNAUTHORIZED');
  });
});
