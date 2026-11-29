import type { DataResult } from '../models/dataResult.js';
import type { LeitnerDueSummary } from '../models/leitner.js';

export interface LeitnerRepository {
  getDueCardsSummary(): Promise<DataResult<LeitnerDueSummary>>;
}
