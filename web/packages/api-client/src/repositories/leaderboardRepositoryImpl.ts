import { okResult, type DataResult } from '@aispeaking/domain/models/dataResult';
import type { JourneyLeaderboard } from '@aispeaking/domain/models/leaderboard';
import type { LeaderboardRepository } from '@aispeaking/domain/repositories/leaderboardRepository';
import type { LeaderboardApi } from '../api/leaderboardApi.js';
import { resolveMediaUrl } from '../http/mediaUrl.js';

export class LeaderboardRepositoryImpl implements LeaderboardRepository {
  constructor(
    private readonly api: LeaderboardApi,
    private readonly mediaBaseUrl = '',
  ) {}

  async getJourneyLeaderboard(page = 1, pageSize = 20): Promise<DataResult<JourneyLeaderboard>> {
    const response = await this.api.getJourneyLeaderboard(page, pageSize);
    if (!response.ok) return response;

    return okResult(
      {
        currentUserRank: response.data.currentUserRank ?? null,
        items: response.data.items.map((item) => ({
          ...item,
          avatarUrl: resolveMediaUrl(item.avatarUrl, this.mediaBaseUrl),
        })),
        page: response.data.page ?? page,
        pageSize: response.data.pageSize ?? pageSize,
        totalCount: response.data.totalCount ?? response.data.items.length,
      },
      response.message,
    );
  }
}
