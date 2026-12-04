import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  DictionaryLookupRequestDto,
  DictionaryLookupResponseDto,
} from '../dto/dictionaryDto.js';
import type { HttpClient } from '../http/httpClient.js';

const BASE_PATH = '/api/v2/dictionary';

/**
 * Typed HTTP client for the Ktor dictionary endpoints
 * (`/api/v2/dictionary/*`), matching `DictionaryRouting.kt`.
 */
export class DictionaryApi {
  constructor(private readonly client: HttpClient) {}

  /** `POST /api/v2/dictionary/lookup` */
  lookup(body: DictionaryLookupRequestDto): Promise<DataResult<DictionaryLookupResponseDto>> {
    return this.client.post<DictionaryLookupResponseDto, DictionaryLookupRequestDto>(
      `${BASE_PATH}/lookup`,
      body,
    );
  }
}
