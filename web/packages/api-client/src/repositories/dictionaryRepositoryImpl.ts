import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import type { DictionaryRepository } from '@aispeaking/domain/repositories/dictionaryRepository';
import type { DictionaryApi } from '../api/dictionaryApi.js';
import { mapDictionaryLookupDtoToDomain } from '../mappers/dictionaryMapper.js';
import { resolveMediaUrl } from '../http/mediaUrl.js';

/** Data-layer implementation of {@link DictionaryRepository} over `/api/v2/dictionary/lookup`. */
export class DictionaryRepositoryImpl implements DictionaryRepository {
  constructor(
    private readonly dictionaryApi: DictionaryApi,
    private readonly mediaBaseUrl = '',
  ) {}

  async lookup(
    word: string,
    contextSentence?: string | null,
  ): Promise<DataResult<DictionaryEntry>> {
    const result = await this.dictionaryApi.lookup({
      word,
      contextSentence: contextSentence ?? null,
    });
    if (!result.ok) {
      return errResult(result.error);
    }
    const mapped = mapDictionaryLookupDtoToDomain(result.data);
    return okResult(
      {
        ...mapped,
        audioUrl: resolveMediaUrl(mapped.audioUrl, this.mediaBaseUrl),
      },
      result.message,
    );
  }
}
