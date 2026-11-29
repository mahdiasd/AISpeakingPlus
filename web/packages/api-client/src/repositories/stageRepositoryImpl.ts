import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  AccessTier,
  HomeStagesWindow,
  LocalGuestProgress,
  Stage,
} from '@aispeaking/domain/models/stage';
import type { StageRepository } from '@aispeaking/domain/repositories/stageRepository';
import type { StageApi } from '../api/stageApi.js';
import {
  mapHomeStagesDtoToDomain,
  mapStageDetailDtoToDomain,
  mapStageSummaryDtoToDomain,
} from '../mappers/stageMapper.js';
import {
  clearLocalGuestProgressList,
  readLocalGuestProgressList,
  saveLocalGuestProgressItem,
  toLocalGuestStageProgress,
} from '../storage/guestProgressStorage.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

export class StageRepositoryImpl implements StageRepository {
  constructor(
    private readonly stageApi: StageApi,
    private readonly storage: StorageAdapter,
  ) {}

  async getHomeStages(
    tier: AccessTier,
    lookahead = 2,
  ): Promise<DataResult<HomeStagesWindow>> {
    let networkResult = await this.stageApi.getHomeStages(lookahead);
    let clearedStaleToken = false;

    if (!networkResult.ok && networkResult.error.kind === 'UNAUTHORIZED') {
      this.clearAuthToken();
      clearedStaleToken = true;
      networkResult = await this.stageApi.getHomeStages(lookahead, { skipAuth: true });
    }

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const mapped = mapHomeStagesDtoToDomain(networkResult.data);
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(mapped, networkResult.message);
    }

    const localList = readLocalGuestProgressList(this.storage);
    if (localList.length === 0) {
      return okResult(mapped, networkResult.message);
    }

    const mergedStages = this.mergeGuestProgress(mapped.stages, localList);
    const completedStagesCount = mergedStages.filter(
      (stage) => (stage.userProgress?.stars ?? 0) > 0,
    ).length;
    const totalStarsEarned = mergedStages.reduce(
      (sum, stage) => sum + (stage.userProgress?.stars ?? 0),
      0,
    );

    return okResult(
      {
        ...mapped,
        currentTier: 'GUEST',
        completedStagesCount: Math.max(mapped.completedStagesCount, completedStagesCount),
        totalStarsEarned: Math.max(mapped.totalStarsEarned, totalStarsEarned),
        stages: mergedStages,
      },
      networkResult.message,
    );
  }

  async getStages(tier: AccessTier): Promise<DataResult<Stage[]>> {
    let networkResult = await this.stageApi.getStages();
    let clearedStaleToken = false;

    if (!networkResult.ok && networkResult.error.kind === 'UNAUTHORIZED') {
      this.clearAuthToken();
      clearedStaleToken = true;
      networkResult = await this.stageApi.getStages({ skipAuth: true });
    }

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const stages = networkResult.data.stages.map(mapStageSummaryDtoToDomain);
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(stages, networkResult.message);
    }

    const localList = readLocalGuestProgressList(this.storage);
    return okResult(this.mergeGuestProgress(stages, localList), networkResult.message);
  }

  async getStageDetail(stageId: string, tier: AccessTier): Promise<DataResult<Stage>> {
    let networkResult = await this.stageApi.getStageDetail(stageId);
    let clearedStaleToken = false;

    if (!networkResult.ok && networkResult.error.kind === 'UNAUTHORIZED') {
      this.clearAuthToken();
      clearedStaleToken = true;
      networkResult = await this.stageApi.getStageDetail(stageId, { skipAuth: true });
    }

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const stage = mapStageDetailDtoToDomain(networkResult.data);
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(stage, networkResult.message);
    }

    const local = readLocalGuestProgressList(this.storage).find(
      (item) => item.stageId === stageId,
    );
    if (!local) {
      return okResult(stage, networkResult.message);
    }

    return okResult(
      { ...stage, userProgress: toLocalGuestStageProgress(local) },
      networkResult.message,
    );
  }

  async saveLocalGuestProgress(progress: LocalGuestProgress): Promise<DataResult<void>> {
    saveLocalGuestProgressItem(this.storage, progress);
    return okResult(undefined);
  }

  async getLocalGuestProgress(): Promise<DataResult<LocalGuestProgress[]>> {
    return okResult(readLocalGuestProgressList(this.storage));
  }

  async clearLocalGuestProgress(): Promise<DataResult<void>> {
    clearLocalGuestProgressList(this.storage);
    return okResult(undefined);
  }

  private clearAuthToken(): void {
    this.storage.removeItem(StorageKeys.TOKEN);
    this.storage.removeItem(StorageKeys.USER);
  }

  private isGuestContext(tier: AccessTier, clearedStaleToken: boolean): boolean {
    if (clearedStaleToken || tier === 'GUEST') {
      return true;
    }
    const token = this.storage.getItem(StorageKeys.TOKEN);
    return !token || token.trim().length === 0;
  }

  private mergeGuestProgress(
    stages: readonly Stage[],
    localList: readonly LocalGuestProgress[],
  ): Stage[] {
    if (localList.length === 0) return [...stages];
    const localMap = new Map(localList.map((item) => [item.stageId, item]));
    return stages.map((stage) => {
      const local = localMap.get(stage.id);
      if (!local) return stage;
      return {
        ...stage,
        userProgress: toLocalGuestStageProgress(local),
      };
    });
  }
}
