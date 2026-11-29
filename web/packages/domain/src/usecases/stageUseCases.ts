import type { DataResult } from '../models/dataResult.js';
import type {
  AccessTier,
  HomeStagesWindow,
  Stage,
  StageProgress,
} from '../models/stage.js';
import type { StageProgressRepository } from '../repositories/stageProgressRepository.js';
import type { StageRepository } from '../repositories/stageRepository.js';

export class GetHomeStagesUseCase {
  constructor(private readonly stageRepository: StageRepository) {}

  async execute(tier: AccessTier, lookahead = 2): Promise<DataResult<HomeStagesWindow>> {
    return this.stageRepository.getHomeStages(tier, lookahead);
  }
}

export class GetStageDetailUseCase {
  constructor(private readonly stageRepository: StageRepository) {}

  async execute(stageId: string, tier: AccessTier): Promise<DataResult<Stage>> {
    return this.stageRepository.getStageDetail(stageId, tier);
  }
}

export class SyncGuestProgressUseCase {
  constructor(private readonly repository: StageProgressRepository) {}

  async execute(): Promise<DataResult<StageProgress[]>> {
    return this.repository.syncGuestProgress();
  }
}
