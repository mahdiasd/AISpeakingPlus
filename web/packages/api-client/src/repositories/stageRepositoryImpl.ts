import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  AccessTier,
  HomeStagesWindow,
  LocalGuestProgress,
  Stage,
  StageCatalogPage,
} from '@aispeaking/domain/models/stage';
import type { StageRepository } from '@aispeaking/domain/repositories/stageRepository';
import type { StageApi } from '../api/stageApi.js';
import type { RequestOptions } from '../http/httpClient.js';
import { resolveMediaUrl, resolveRequiredMediaUrl } from '../http/mediaUrl.js';
import {
  mapHomeStagesDtoToDomain,
  mapStageCatalogPageDtoToDomain,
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
    private readonly mediaBaseUrl = '',
  ) {}

  private withResolvedMedia(stage: Stage): Stage {
    if (!this.mediaBaseUrl) return stage;
    return {
      ...stage,
      backgroundUrl: resolveRequiredMediaUrl(stage.backgroundUrl, this.mediaBaseUrl),
      characterAvatarUrl: resolveMediaUrl(stage.characterAvatarUrl, this.mediaBaseUrl),
    };
  }

  async getHomeStages(
    tier: AccessTier,
    lookahead = 2,
  ): Promise<DataResult<HomeStagesWindow>> {
    const { result: networkResult, clearedStaleToken } = await this.executeWithGuestFallback(
      (options) => this.stageApi.getHomeStages(lookahead, options),
    );

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const rawMapped = mapHomeStagesDtoToDomain(networkResult.data);
    const mapped: HomeStagesWindow = {
      ...rawMapped,
      stages: rawMapped.stages.map((s) => this.withResolvedMedia(s)),
    };
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(mapped, networkResult.message);
    }

    const localList = readLocalGuestProgressList(this.storage);
    if (localList.length === 0) {
      return okResult(mapped, networkResult.message);
    }

    let mergedStages = this.normalizeGuestLocks(this.mergeGuestProgress(mapped.stages, localList));
    if (!mergedStages.some((stage) => (stage.userProgress?.stars ?? 0) === 0)) {
      mergedStages = await this.extendGuestWindow(mergedStages);
    }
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
    const { result: networkResult, clearedStaleToken } = await this.executeWithGuestFallback(
      (options) => this.stageApi.getStages(options),
    );

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const stages = networkResult.data.stages.map((dto) =>
      this.withResolvedMedia(mapStageSummaryDtoToDomain(dto)),
    );
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(stages, networkResult.message);
    }

    const localList = readLocalGuestProgressList(this.storage);
    return okResult(this.mergeGuestProgress(stages, localList), networkResult.message);
  }

  async getStagesPage(
    tier: AccessTier,
    page = 1,
    pageSize = 40,
  ): Promise<DataResult<StageCatalogPage>> {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
    const safePageSize = Number.isFinite(pageSize)
      ? Math.max(1, Math.min(100, Math.trunc(pageSize)))
      : 40;

    const { result: networkResult, clearedStaleToken } = await this.executeWithGuestFallback(
      (options) => this.stageApi.getStagesPage(safePage, safePageSize, options),
    );

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const rawMapped = mapStageCatalogPageDtoToDomain(
      networkResult.data.data,
      networkResult.data.pagingMeta,
      safePage,
    );
    const mapped: StageCatalogPage = {
      ...rawMapped,
      stages: rawMapped.stages.map((s) => this.withResolvedMedia(s)),
    };
    if (!this.isGuestContext(tier, clearedStaleToken)) {
      return okResult(mapped, networkResult.message);
    }

    const localList = readLocalGuestProgressList(this.storage);
    if (localList.length === 0) {
      return okResult({ ...mapped, currentTier: 'GUEST' }, networkResult.message);
    }

    const mergedStages = this.mergeGuestProgress(mapped.stages, localList);
    const serverPageCompleted = mapped.stages.filter(
      (stage) => (stage.userProgress?.stars ?? 0) > 0,
    ).length;
    const serverPageStars = mapped.stages.reduce(
      (sum, stage) => sum + (stage.userProgress?.stars ?? 0),
      0,
    );
    const mergedPageCompleted = mergedStages.filter(
      (stage) => (stage.userProgress?.stars ?? 0) > 0,
    ).length;
    const mergedPageStars = mergedStages.reduce(
      (sum, stage) => sum + (stage.userProgress?.stars ?? 0),
      0,
    );
    const localTotalCompleted = localList.filter((item) => item.stars > 0).length;
    const localTotalStars = localList.reduce((sum, item) => sum + item.stars, 0);

    const completedStagesCount = Math.max(
      mapped.completedStagesCount + (mergedPageCompleted - serverPageCompleted),
      localTotalCompleted,
    );
    const totalStarsEarned = Math.max(
      mapped.totalStarsEarned + (mergedPageStars - serverPageStars),
      localTotalStars,
    );

    const activeStageOrderIndex = this.resolveGuestActiveStageOrderIndex(
      mapped,
      mergedStages,
      localList,
    );

    return okResult(
      {
        ...mapped,
        currentTier: 'GUEST',
        stages: mergedStages,
        completedStagesCount,
        totalStarsEarned,
        activeStageOrderIndex,
      },
      networkResult.message,
    );
  }

  async getStageDetail(stageId: string, tier: AccessTier): Promise<DataResult<Stage>> {
    const { result: networkResult, clearedStaleToken } = await this.executeWithGuestFallback(
      (options) => this.stageApi.getStageDetail(stageId, options),
    );

    if (!networkResult.ok) {
      return errResult(networkResult.error);
    }

    const stage = this.withResolvedMedia(mapStageDetailDtoToDomain(networkResult.data));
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

  private async executeWithGuestFallback<T>(
    request: (options?: RequestOptions) => Promise<DataResult<T>>,
  ): Promise<{ readonly result: DataResult<T>; readonly clearedStaleToken: boolean }> {
    let result = await request();
    let clearedStaleToken = false;

    if (!result.ok && result.error.kind === 'UNAUTHORIZED') {
      this.clearAuthToken();
      clearedStaleToken = true;
      result = await request({ skipAuth: true });
    }

    return { result, clearedStaleToken };
  }

  private resolveGuestActiveStageOrderIndex(
    mapped: StageCatalogPage,
    mergedStages: readonly Stage[],
    localList: readonly LocalGuestProgress[],
  ): number | null {
    const localIds = new Set(localList.map((item) => item.stageId));
    const pageAffectedByLocal = mergedStages.some(
      (stage) => localIds.has(stage.id) && (stage.userProgress?.stars ?? 0) > 0,
    );
    if (!pageAffectedByLocal) {
      return mapped.activeStageOrderIndex;
    }

    const firstUncompleted = mergedStages.find((stage) => (stage.userProgress?.stars ?? 0) === 0);
    if (firstUncompleted) {
      return firstUncompleted.orderIndex;
    }
    if (!mapped.hasMore && mergedStages.length > 0) {
      return mergedStages[mergedStages.length - 1]!.orderIndex;
    }
    return mapped.activeStageOrderIndex;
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

  /** Guests who finished a stage see the next stage as a registration gate, never as an empty/previous-stage lock. */
  private normalizeGuestLocks(stages: readonly Stage[]): Stage[] {
    return stages.map((stage, index) => {
      const prev = stages[index - 1];
      const prevDone = prev !== undefined && (prev.userProgress?.stars ?? 0) > 0;
      if (
        stage.lockStatus === 'LOCKED_PREVIOUS_STAGE' &&
        (stage.userProgress?.stars ?? 0) === 0 &&
        prevDone
      ) {
        return { ...stage, lockStatus: 'LOCKED_REGISTRATION' as const };
      }
      return stage;
    });
  }

  /** When every stage in the server window is finished locally, pull the following stages from the catalog. */
  private async extendGuestWindow(window: Stage[]): Promise<Stage[]> {
    const page = await this.getStagesPage('GUEST', 1, 40);
    if (!page.ok) return window;
    const all = this.normalizeGuestLocks(page.data.stages);
    const firstOpen = all.findIndex((stage) => (stage.userProgress?.stars ?? 0) === 0);
    if (firstOpen < 0) return window;
    const merged = all.slice(Math.max(0, firstOpen - 1), firstOpen + 3);
    return merged.length > 0 ? merged : window;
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
