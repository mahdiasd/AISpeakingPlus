import { describe, expect, it, vi } from 'vitest';
import { okResult } from '../models/dataResult.js';
import type { DictionaryEntry } from '../models/dictionary.js';
import { validateDictionaryQuery } from '../models/dictionary.js';
import type { DictionaryRepository } from '../repositories/dictionaryRepository.js';
import { LookupDictionaryUseCase } from '../usecases/dictionaryUseCases.js';

function makeEntry(overrides: Partial<DictionaryEntry> = {}): DictionaryEntry {
  return {
    id: 'lex-1',
    headword: 'perseverance',
    phonetic: "/ˌpɜːrsə'vɪrəns/",
    partOfSpeech: 'noun',
    contextMeaningFa: 'پشتکار',
    otherMeaningsFa: ['استقامت', 'پایداری'],
    definitionEn: 'Continued effort despite difficulties.',
    sampleSentenceEn: 'Success requires perseverance.',
    sampleSentenceFa: 'موفقیت به پشتکار نیاز دارد.',
    audioUrl: '/audio_cache/words/perseverance.mp3',
    ...overrides,
  };
}

describe('LookupDictionaryUseCase', () => {
  it('accepts single words, phrases, and short English sentences', () => {
    expect(validateDictionaryQuery('perseverance').isValid).toBe(true);
    expect(validateDictionaryQuery('take care of').isValid).toBe(true);
    expect(validateDictionaryQuery('How are you doing today?').isValid).toBe(true);
  });

  it('rejects blank, Persian, mixed alphanumeric, or overly long input', () => {
    expect(validateDictionaryQuery('   ').isValid).toBe(false);
    expect(validateDictionaryQuery('سلام').isValid).toBe(false);
    expect(validateDictionaryQuery('word123').isValid).toBe(false);
    expect(validateDictionaryQuery('one two three four five six seven eight nine ten eleven twelve thirteen').isValid).toBe(false);
  });

  it('normalizes whitespace and calls repository.lookup', async () => {
    const repo: DictionaryRepository = {
      lookup: vi.fn(async () => okResult(makeEntry())),
    };
    const useCase = new LookupDictionaryUseCase(repo);

    const result = await useCase.execute('  perseverance  ');

    expect(result.ok).toBe(true);
    expect(repo.lookup).toHaveBeenCalledWith('perseverance', null);
  });

  it('returns BAD_REQUEST locally without calling repository when invalid', async () => {
    const repo: DictionaryRepository = {
      lookup: vi.fn(),
    };
    const useCase = new LookupDictionaryUseCase(repo);

    const result = await useCase.execute('سلام');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('BAD_REQUEST');
    }
    expect(repo.lookup).not.toHaveBeenCalled();
  });
});
