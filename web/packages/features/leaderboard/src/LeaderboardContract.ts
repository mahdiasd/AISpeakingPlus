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
  const usedUserIds = new Set<string>();

  const claim = (candidate: LeaderboardEntry | null): LeaderboardEntry | null => {
    if (candidate === null || usedUserIds.has(candidate.userId)) return null;
    usedUserIds.add(candidate.userId);
    return candidate;
  };

  // Each podium slot prefers the entry whose explicit rank matches it, so a learner
  // keeps their real rank (rank 2 → Silver, rank 3 → Bronze) and can never occupy
  // two slots when e.g. `items` has no rank-1 entry.
  let first = claim(items.find((entry) => entry.rank === 1) ?? null);
  let second = claim(items.find((entry) => entry.rank === 2) ?? null);
  let third = claim(items.find((entry) => entry.rank === 3) ?? null);

  // Tolerate non-contiguous rank values by filling any still-empty slot from the
  // ordered list, skipping learners already claimed by another slot.
  for (const entry of items) {
    if (usedUserIds.has(entry.userId)) continue;
    if (first === null) first = claim(entry);
    else if (second === null) second = claim(entry);
    else if (third === null) third = claim(entry);
    else break;
  }

  const rest = items.filter(
    (entry) => entry.rank > 3 && !usedUserIds.has(entry.userId),
  );

  return { first, second, third, rest };
}
