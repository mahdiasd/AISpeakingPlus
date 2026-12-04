import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { validateDictionaryQuery, type DictionaryEntry } from '../models/dictionary.js';
import { createAppError } from '../models/error.js';
import type { DictionaryRepository } from '../repositories/dictionaryRepository.js';

/**
 * Validates an English word, phrase, or short sentence and queries the backend
 * dictionary service (`POST /api/v2/dictionary/lookup`) for its Persian meaning,
 * phonetic transcription, examples, and pronunciation audio.
 */
export class LookupDictionaryUseCase {
  constructor(private readonly dictionaryRepository: DictionaryRepository) {}

  async execute(
    word: string,
    contextSentence?: string | null,
  ): Promise<DataResult<DictionaryEntry>> {
    const validation = validateDictionaryQuery(word);
    if (!validation.isValid) {
      return errResult(
        createAppError('BAD_REQUEST', validation.reasonFa ?? 'عبارت واردشده معتبر نیست.', 400),
      );
    }

    const cleanContext = contextSentence?.trim();
    return this.dictionaryRepository.lookup(
      validation.cleaned,
      cleanContext && cleanContext.length > 0 ? cleanContext : null,
    );
  }
}
