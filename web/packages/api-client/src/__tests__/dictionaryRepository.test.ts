import { describe, expect, it, vi } from 'vitest';
import { DictionaryApi } from '../api/dictionaryApi.js';
import { HttpClient } from '../http/httpClient.js';
import { DictionaryRepositoryImpl } from '../repositories/dictionaryRepositoryImpl.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('DictionaryRepositoryImpl', () => {
  it('posts lookup request to /api/v2/dictionary/lookup and maps response to domain', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          id: 'lex-123',
          headword: 'break a leg',
          phonetic: "/breɪk ə lɛɡ/",
          partOfSpeech: 'idiom',
          contextMeaningFa: 'موفق باشی',
          otherMeaningsFa: ['شانس باهات باشه'],
          definitionEn: 'Used to wish someone good luck.',
          sampleSentenceEn: 'Break a leg in your interview!',
          sampleSentenceFa: 'در مصاحبه‌ات موفق باشی!',
          audioUrl: '/audio_cache/words/lex-123.mp3',
        },
      }),
    );
    const repo = new DictionaryRepositoryImpl(
      new DictionaryApi(new HttpClient({ fetchImpl: fetchMock })),
    );

    const result = await repo.lookup('break a leg');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v2/dictionary/lookup',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ word: 'break a leg', contextSentence: null }),
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.id).toBe('lex-123');
      expect(result.data.headword).toBe('break a leg');
      expect(result.data.contextMeaningFa).toBe('موفق باشی');
      expect(result.data.otherMeaningsFa).toEqual(['شانس باهات باشه']);
      expect(result.data.sampleSentenceEn).toBe('Break a leg in your interview!');
    }
  });
});
