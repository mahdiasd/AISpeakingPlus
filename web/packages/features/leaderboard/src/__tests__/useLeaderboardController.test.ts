import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createAppError } from '@aispeaking/domain/models/error';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  JourneyLeaderboard,
  LeaderboardEntry,
} from '@aispeaking/domain/models/leaderboard';
import type { GetJourneyLeaderboardUseCase } from '@aispeaking/domain/usecases/leaderboardUseCases';
import type { LeaderboardEffect } from '../LeaderboardContract.js';
import {
  useLeaderboardController,
  type UseLeaderboardControllerDeps,
} from '../useLeaderboardController.js';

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

function makeLeaderboard(
  items: readonly LeaderboardEntry[],
  currentUserRank: LeaderboardEntry | null = null,
): JourneyLeaderboard {
  return {
    currentUserRank,
    items,
    page: 1,
    pageSize: 50,
    totalCount: items.length,
  };
}

function createDeps(
  execute: ReturnType<typeof vi.fn>,
  overrides: Partial<UseLeaderboardControllerDeps> = {},
) {
  const onEffect = vi.fn<(effect: LeaderboardEffect) => void>();
  const onAnalyticsEvent = vi.fn();

  const deps: UseLeaderboardControllerDeps = {
    getJourneyLeaderboardUseCase: { execute } as unknown as GetJourneyLeaderboardUseCase,
    onEffect,
    onAnalyticsEvent,
    ...overrides,
  };

  return { deps, onEffect, onAnalyticsEvent };
}

describe('useLeaderboardController', () => {
  it('loads page 1 / pageSize 50 on mount and fires EVENT_LEADERBOARD_OPENED', async () => {
    const execute = vi
      .fn()
      .mockResolvedValue(okResult(makeLeaderboard([makeEntry(1), makeEntry(2)])));
    const { deps, onAnalyticsEvent } = createDeps(execute);

    const { result } = renderHook(() => useLeaderboardController(deps));

    expect(result.current.uiState.isLoading).toBe(true);
    expect(result.current.uiState.leaderboard).toBeNull();

    await waitFor(() => {
      expect(result.current.uiState.leaderboard).not.toBeNull();
    });

    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute).toHaveBeenCalledWith(1, 50);
    expect(result.current.uiState.isLoading).toBe(false);
    expect(result.current.uiState.isRefreshing).toBe(false);
    expect(onAnalyticsEvent).toHaveBeenCalledWith('leaderboard_opened');
  });

  it('keeps cached rankings visible and toggles isRefreshing during refresh', async () => {
    let resolveRefresh!: (value: ReturnType<typeof okResult<JourneyLeaderboard>>) => void;
    const refreshPromise = new Promise<ReturnType<typeof okResult<JourneyLeaderboard>>>(
      (resolve) => {
        resolveRefresh = resolve;
      },
    );

    const execute = vi
      .fn()
      .mockResolvedValueOnce(okResult(makeLeaderboard([makeEntry(1)])))
      .mockReturnValueOnce(refreshPromise);
    const { deps, onAnalyticsEvent } = createDeps(execute);

    const { result } = renderHook(() => useLeaderboardController(deps));

    await waitFor(() => {
      expect(result.current.uiState.leaderboard).not.toBeNull();
    });

    act(() => {
      result.current.processIntent({ type: 'REFRESH' });
    });

    expect(result.current.uiState.isRefreshing).toBe(true);
    expect(result.current.uiState.leaderboard).not.toBeNull();

    await act(async () => {
      resolveRefresh(okResult(makeLeaderboard([makeEntry(1), makeEntry(2)])));
    });

    await waitFor(() => {
      expect(result.current.uiState.isRefreshing).toBe(false);
    });
    expect(result.current.uiState.leaderboard?.items).toHaveLength(2);
    expect(execute).toHaveBeenCalledTimes(2);
    expect(onAnalyticsEvent).toHaveBeenCalledTimes(2);
  });

  it('guards against overlapping requests with the isFetchingRef concurrency lock', async () => {
    let resolveFirst!: (value: ReturnType<typeof okResult<JourneyLeaderboard>>) => void;
    const firstPromise = new Promise<ReturnType<typeof okResult<JourneyLeaderboard>>>(
      (resolve) => {
        resolveFirst = resolve;
      },
    );

    const execute = vi.fn().mockReturnValueOnce(firstPromise);
    const { deps } = createDeps(execute);

    const { result } = renderHook(() => useLeaderboardController(deps));

    act(() => {
      result.current.processIntent({ type: 'REFRESH' });
      result.current.processIntent({ type: 'REFRESH' });
    });

    // In-flight guard must block the duplicate refresh -> exactly one execute call.
    expect(execute).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst(okResult(makeLeaderboard([makeEntry(1)])));
    });
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('surfaces a Persian error state and retries via REFRESH', async () => {
    const execute = vi
      .fn()
      .mockResolvedValueOnce(errResult(createAppError('NETWORK_UNAVAILABLE', 'خطای شبکه آزمایشی')))
      .mockResolvedValueOnce(okResult(makeLeaderboard([makeEntry(1)])));
    const { deps } = createDeps(execute);

    const { result } = renderHook(() => useLeaderboardController(deps));

    await waitFor(() => {
      expect(result.current.uiState.errorMessage).toBe('خطای شبکه آزمایشی');
    });
    expect(result.current.uiState.isLoading).toBe(false);
    expect(result.current.uiState.leaderboard).toBeNull();

    act(() => {
      result.current.processIntent({ type: 'REFRESH' });
    });

    await waitFor(() => {
      expect(result.current.uiState.leaderboard).not.toBeNull();
    });
    expect(result.current.uiState.errorMessage).toBeNull();
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('emits NAVIGATE_BACK on BACK_CLICKED', async () => {
    const execute = vi.fn().mockResolvedValue(okResult(makeLeaderboard([makeEntry(1)])));
    const { deps, onEffect } = createDeps(execute);

    const { result } = renderHook(() => useLeaderboardController(deps));

    await waitFor(() => {
      expect(result.current.uiState.leaderboard).not.toBeNull();
    });

    act(() => {
      result.current.processIntent({ type: 'BACK_CLICKED' });
    });

    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });
});
