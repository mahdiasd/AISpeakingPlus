import { okResult, type DataResult } from '@aispeaking/domain/models/dataResult';
import type { JourneyLeaderboard } from '@aispeaking/domain/models/leaderboard';
import type { LeaderboardRepository } from '@aispeaking/domain/repositories/leaderboardRepository';
import type { LeaderboardApi } from '../api/leaderboardApi.js';

export class LeaderboardRepositoryImpl implements LeaderboardRepository {
  constructor(private readonly api: LeaderboardApi) {}

  async getJourneyLeaderboard(page = 1, pageSize = 20): Promise<DataResult<JourneyLeaderboard>> {
    const response = await this.api.getJourneyLeaderboard(page, pageSize);
    if (!response.ok) return response;

    return okResult(
      {
        currentUserRank: response.data.currentUserRank ?? null,
        items: response.data.items,
        page: response.data.page ?? page,
        pageSize: response.data.pageSize ?? pageSize,
        totalCount: response.data.totalCount ?? response.data.items.length,
      },
      response.message,
    );
  }
}
