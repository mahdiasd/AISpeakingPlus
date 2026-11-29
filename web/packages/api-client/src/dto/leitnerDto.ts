export interface LeitnerStatsResponseDto {
  readonly totalCards: number;
  readonly dueCards: number;
  readonly boxCounts?: Record<string, number>;
}
