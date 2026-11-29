import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { LeitnerStatsResponseDto } from '../dto/leitnerDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class LeitnerApi {
  constructor(private readonly client: HttpClient) {}

  getStats(): Promise<DataResult<LeitnerStatsResponseDto>> {
    return this.client.get<LeitnerStatsResponseDto>('/api/v2/leitner/stats');
  }
}
