export interface LeaderboardItemDto {
  readonly rank: number;
  readonly userId: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
  readonly totalStars: number;
  readonly completedStages: number;
}

export interface LeaderboardResponseDto {
  readonly currentUserRank?: LeaderboardItemDto | null;
  readonly items: readonly LeaderboardItemDto[];
  readonly page?: number;
  readonly pageSize?: number;
  readonly totalCount?: number;
}
