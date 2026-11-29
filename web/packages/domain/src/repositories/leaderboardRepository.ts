import type { DataResult } from '../models/dataResult.js';
import type { JourneyLeaderboard } from '../models/leaderboard.js';

export interface LeaderboardRepository {
  getJourneyLeaderboard(page?: number, pageSize?: number): Promise<DataResult<JourneyLeaderboard>>;
}
