import type { DataResult } from '../models/dataResult.js';
import type { DictionaryEntry } from '../models/dictionary.js';

/**
 * Context-aware English-to-Persian dictionary lookup repository.
 * Mirrors `POST /api/v2/dictionary/lookup`.
 */
export interface DictionaryRepository {
  lookup(word: string, contextSentence?: string | null): Promise<DataResult<DictionaryEntry>>;
}
