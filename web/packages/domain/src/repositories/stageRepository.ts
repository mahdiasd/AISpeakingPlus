import type { DataResult } from '../models/dataResult.js';
import type {
  AccessTier,
  HomeStagesWindow,
  LocalGuestProgress,
  Stage,
} from '../models/stage.js';

export interface StageRepository {
  getHomeStages(tier: AccessTier, lookahead?: number): Promise<DataResult<HomeStagesWindow>>;
  getStages(tier: AccessTier): Promise<DataResult<Stage[]>>;
  getStageDetail(stageId: string, tier: AccessTier): Promise<DataResult<Stage>>;
  saveLocalGuestProgress(progress: LocalGuestProgress): Promise<DataResult<void>>;
  getLocalGuestProgress(): Promise<DataResult<LocalGuestProgress[]>>;
  clearLocalGuestProgress(): Promise<DataResult<void>>;
}
