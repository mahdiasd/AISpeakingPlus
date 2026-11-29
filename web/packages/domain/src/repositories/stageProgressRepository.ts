import type { DataResult } from '../models/dataResult.js';
import type { StageProgress } from '../models/stage.js';

export interface StageProgressSummary {
  readonly stageId: string;
  readonly completed: boolean;
  readonly score: number;
}

export interface StageProgressRepository {
  syncGuestProgress(): Promise<DataResult<StageProgress[]>>;
}
