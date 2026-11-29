import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { LeaderboardResponseDto } from '../dto/leaderboardDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class LeaderboardApi {
  constructor(private readonly client: HttpClient) {}

  getJourneyLeaderboard(
    page = 1,
    pageSize = 20,
  ): Promise<DataResult<LeaderboardResponseDto>> {
    return this.client.get<LeaderboardResponseDto>(
      `/api/v2/leaderboard/journey?page=${encodeURIComponent(String(page))}&pageSize=${encodeURIComponent(String(pageSize))}`,
    );
  }
}
