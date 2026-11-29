import type { DataResult } from '../models/dataResult.js';
import type { JourneyLeaderboard } from '../models/leaderboard.js';
import type { LeaderboardRepository } from '../repositories/leaderboardRepository.js';

export class GetJourneyLeaderboardUseCase {
  constructor(private readonly repository: LeaderboardRepository) {}

  async execute(page = 1, pageSize = 20): Promise<DataResult<JourneyLeaderboard>> {
    return this.repository.getJourneyLeaderboard(page, pageSize);
  }
}
