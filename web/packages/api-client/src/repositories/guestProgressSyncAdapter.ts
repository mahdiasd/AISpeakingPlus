import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { okResult } from '@aispeaking/domain/models/dataResult';
import type { StageProgress } from '@aispeaking/domain/models/stage';
import type { StageProgressRepository } from '@aispeaking/domain/repositories/stageProgressRepository';

/**
 * Legacy no-op adapter kept for backwards compatibility until client-app DI
 * switches to StageProgressRepositoryImpl.
 */
export class GuestProgressSyncAdapter implements StageProgressRepository {
  async syncGuestProgress(): Promise<DataResult<StageProgress[]>> {
    return okResult([]);
  }
}
