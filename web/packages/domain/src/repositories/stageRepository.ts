import type { DataResult } from '../models/dataResult.js';
import type {
  AccessTier,
  HomeStagesWindow,
  LocalGuestProgress,
  Stage,
  StageCatalogPage,
} from '../models/stage.js';

export interface StageRepository {
  getHomeStages(tier: AccessTier, lookahead?: number): Promise<DataResult<HomeStagesWindow>>;
  getStages(tier: AccessTier): Promise<DataResult<Stage[]>>;
  getStagesPage(
    tier: AccessTier,
    page?: number,
    pageSize?: number,
  ): Promise<DataResult<StageCatalogPage>>;
  getStageDetail(stageId: string, tier: AccessTier): Promise<DataResult<Stage>>;
  saveLocalGuestProgress(progress: LocalGuestProgress): Promise<DataResult<void>>;
  getLocalGuestProgress(): Promise<DataResult<LocalGuestProgress[]>>;
  clearLocalGuestProgress(): Promise<DataResult<void>>;
}
