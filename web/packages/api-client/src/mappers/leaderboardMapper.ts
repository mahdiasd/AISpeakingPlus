import type {
  JourneyLeaderboard,
  LeaderboardEntry,
} from '@aispeaking/domain/models/leaderboard';
import type { LeaderboardItemDto, LeaderboardResponseDto } from '../dto/leaderboardDto.js';

export function mapLeaderboardEntryDtoToDomain(dto: LeaderboardItemDto): LeaderboardEntry {
  return {
    rank: dto.rank,
    userId: dto.userId,
    displayName: dto.displayName,
    avatarUrl: dto.avatarUrl ?? null,
    totalStars: dto.totalStars,
    completedStages: dto.completedStages,
  };
}

export function mapJourneyLeaderboardDtoToDomain(
  dto: LeaderboardResponseDto,
): JourneyLeaderboard {
  return {
    currentUserRank: dto.currentUserRank
      ? mapLeaderboardEntryDtoToDomain(dto.currentUserRank)
      : null,
    items: (dto.items ?? []).map(mapLeaderboardEntryDtoToDomain),
    page: dto.page ?? 1,
    pageSize: dto.pageSize ?? 20,
    totalCount: dto.totalCount ?? 0,
  };
}
