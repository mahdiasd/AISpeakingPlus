import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { StageProgress } from '@aispeaking/domain/models/stage';
import type { StageProgressRepository } from '@aispeaking/domain/repositories/stageProgressRepository';
import type { StageApi } from '../api/stageApi.js';
import { mapSyncProgressItemResultDtoToDomain } from '../mappers/stageMapper.js';
import {
  clearLocalGuestProgressList,
  readLocalGuestProgressList,
} from '../storage/guestProgressStorage.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';

export class StageProgressRepositoryImpl implements StageProgressRepository {
  constructor(
    private readonly stageApi: StageApi,
    private readonly storage: StorageAdapter,
  ) {}

  async syncGuestProgress(): Promise<DataResult<StageProgress[]>> {
    const localList = readLocalGuestProgressList(this.storage);
    if (localList.length === 0) {
      return okResult([]);
    }

    const networkResult = await this.stageApi.syncProgress({
      items: localList.map((item) => ({
        stageId: item.stageId,
        stars: item.stars,
        bestScore: item.score,
        completedAt: item.completedAt,
      })),
    });

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    clearLocalGuestProgressList(this.storage);

    return okResult(
      networkResult.data.syncedItems.map(mapSyncProgressItemResultDtoToDomain),
      networkResult.message,
    );
  }
}
