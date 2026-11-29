import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { LeitnerDueSummary } from '@aispeaking/domain/models/leitner';
import type { LeitnerRepository } from '@aispeaking/domain/repositories/leitnerRepository';
import type { LeitnerApi } from '../api/leitnerApi.js';
import { mapLeitnerStatsDtoToDomain } from '../mappers/leitnerMapper.js';

export class LeitnerRepositoryImpl implements LeitnerRepository {
  constructor(private readonly leitnerApi: LeitnerApi) {}

  async getDueCardsSummary(): Promise<DataResult<LeitnerDueSummary>> {
    const result = await this.leitnerApi.getStats();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapLeitnerStatsDtoToDomain(result.data), result.message);
  }
}
