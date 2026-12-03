import { describe, expect, it } from 'vitest';
import type { LeaderboardEntry } from '@aispeaking/domain/models/leaderboard';
import {
  selectPodiumEntries,
  shouldShowCurrentUserStanding,
} from '../LeaderboardContract.js';

function makeEntry(rank: number, overrides: Partial<LeaderboardEntry> = {}): LeaderboardEntry {
  return {
    rank,
    userId: `user-${rank}`,
    displayName: `Learner ${rank}`,
    avatarUrl: null,
    totalStars: 100 - rank,
    completedStages: 10 - rank,
    ...overrides,
  };
}

function podiumUserIds(selection: ReturnType<typeof selectPodiumEntries>): string[] {
  return [selection.first, selection.second, selection.third]
    .filter((entry): entry is LeaderboardEntry => entry !== null)
    .map((entry) => entry.userId);
}

describe('selectPodiumEntries', () => {
  it('maps matching ranks to the gold / silver / bronze slots and lists rank 4+ in rest', () => {
    const items = [makeEntry(1), makeEntry(2), makeEntry(3), makeEntry(4), makeEntry(5)];
    const selection = selectPodiumEntries(items);

    expect(selection.first?.rank).toBe(1);
    expect(selection.second?.rank).toBe(2);
    expect(selection.third?.rank).toBe(3);
    expect(selection.rest.map((entry) => entry.rank)).toEqual([4, 5]);
  });

  it('never assigns the same learner to two podium slots when rank 1 is missing', () => {
    // Regression: `byRank(1) ?? items[0]` used to place the rank-2 learner in both
    // the gold and silver slots when no rank-1 entry existed.
    const items = [makeEntry(2), makeEntry(3)];
    const selection = selectPodiumEntries(items);
    const ids = podiumUserIds(selection);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(2);
    // Rank placement stays faithful: rank 2 → Silver, rank 3 → Bronze, Gold empty.
    expect(selection.first).toBeNull();
    expect(selection.second?.rank).toBe(2);
    expect(selection.third?.rank).toBe(3);
  });

  it('never duplicates a learner across podium slots for non-contiguous input', () => {
    const inputs: readonly (readonly LeaderboardEntry[])[] = [
      [makeEntry(3), makeEntry(4)],
      [makeEntry(1), makeEntry(4)],
      [makeEntry(2)],
      [makeEntry(1), makeEntry(3), makeEntry(4)],
    ];

    for (const items of inputs) {
      const ids = podiumUserIds(selectPodiumEntries(items));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('returns null slots and empty rest for an empty list', () => {
    const selection = selectPodiumEntries([]);
    expect(selection.first).toBeNull();
    expect(selection.second).toBeNull();
    expect(selection.third).toBeNull();
    expect(selection.rest).toHaveLength(0);
  });

  it('keeps podium users out of the rest list', () => {
    const selection = selectPodiumEntries([makeEntry(1), makeEntry(2), makeEntry(3)]);
    expect(selection.rest).toHaveLength(0);
  });
});

describe('shouldShowCurrentUserStanding', () => {
  const base = { items: [], page: 1, pageSize: 50, totalCount: 0 } as const;

  it('is false when currentUserRank is null (guest) or within the Top 3', () => {
    expect(shouldShowCurrentUserStanding(null)).toBe(false);
    expect(shouldShowCurrentUserStanding({ ...base, currentUserRank: null })).toBe(false);
    expect(shouldShowCurrentUserStanding({ ...base, currentUserRank: makeEntry(3) })).toBe(false);
  });

  it('is true only when the current user ranks outside the Top 3', () => {
    expect(shouldShowCurrentUserStanding({ ...base, currentUserRank: makeEntry(4) })).toBe(true);
  });
});
