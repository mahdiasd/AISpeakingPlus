import type {
  JourneyLeaderboard,
  LeaderboardEntry,
} from '@aispeaking/domain/models/leaderboard';

/** Server-computed page window matching `LeaderboardViewModel.kt` (`page = 1, pageSize = 50`). */
export const LEADERBOARD_PAGE = 1;
export const LEADERBOARD_PAGE_SIZE = 50;

/** Centered RTL screen title. */
export const LEADERBOARD_TITLE = 'جدول برترین‌ها';

/** Analytics event name emitted whenever the leaderboard is loaded or refreshed. */
export const LEADERBOARD_OPENED_EVENT = 'leaderboard_opened';

export interface LeaderboardUiState {
  readonly isLoading: boolean;
  readonly isRefreshing: boolean;
  readonly leaderboard: JourneyLeaderboard | null;
  readonly errorMessage: string | null;
}

export type LeaderboardIntent =
  | { readonly type: 'REFRESH' }
  | { readonly type: 'BACK_CLICKED' };

export type LeaderboardEffect = { readonly type: 'NAVIGATE_BACK' };

/**
 * Fire-and-forget analytics hook for leaderboard interactions.
 * Mirrors `AnalyticsEvents.EVENT_LEADERBOARD_OPENED` on KMP (`leaderboard_opened`).
 */
export type LeaderboardAnalyticsHandler = (
  eventName: string,
  params?: Readonly<Record<string, string | number>>,
) => void;

export interface PodiumSelection {
  readonly first: LeaderboardEntry | null;
  readonly second: LeaderboardEntry | null;
  readonly third: LeaderboardEntry | null;
  readonly rest: readonly LeaderboardEntry[];
}

/**
 * The current-user standing bar is shown only when an authenticated learner is
 * ranked strictly below the Top 3 (guests receive `currentUserRank: null`).
 */
export function shouldShowCurrentUserStanding(
  leaderboard: JourneyLeaderboard | null,
): boolean {
  const rank = leaderboard?.currentUserRank;
  return rank != null && rank.rank > 3;
}

/**
 * Splits leaderboard items into the Top-3 podium slots (Gold #1 / Silver #2 /
 * Bronze #3) and the remaining Rank 4+ list.
 *
 * Tolerates 0/1/2/3+ entries: missing podium slots resolve to `null`, and podium
 * users are never duplicated into the `rest` list.
 */
export function selectPodiumEntries(items: readonly LeaderboardEntry[]): PodiumSelection {
  const byRank = (rank: number): LeaderboardEntry | null =>
    items.find((entry) => entry.rank === rank) ?? null;

  const first = byRank(1) ?? items[0] ?? null;
  const second = byRank(2) ?? items[1] ?? null;
  const third = byRank(3) ?? items[2] ?? null;

  const podiumUserIds = new Set(
    [first, second, third]
      .filter((entry): entry is LeaderboardEntry => entry !== null)
      .map((entry) => entry.userId),
  );

  const rest = items.filter(
    (entry) => entry.rank > 3 && !podiumUserIds.has(entry.userId),
  );

  return { first, second, third, rest };
}
