import { useCallback, useEffect, useRef, useState } from 'react';
import type { GetJourneyLeaderboardUseCase } from '@aispeaking/domain/usecases/leaderboardUseCases';
import {
  LEADERBOARD_OPENED_EVENT,
  LEADERBOARD_PAGE,
  LEADERBOARD_PAGE_SIZE,
  type LeaderboardAnalyticsHandler,
  type LeaderboardEffect,
  type LeaderboardIntent,
  type LeaderboardUiState,
} from './LeaderboardContract.js';

export interface UseLeaderboardControllerDeps {
  readonly getJourneyLeaderboardUseCase: GetJourneyLeaderboardUseCase;
  readonly onEffect: (effect: LeaderboardEffect) => void;
  readonly onAnalyticsEvent?: LeaderboardAnalyticsHandler;
}

const INITIAL_LOAD_ERROR = 'خطا در دریافت جدول رده‌بندی. لطفاً دوباره تلاش کنید.';

const INITIAL_STATE: LeaderboardUiState = {
  isLoading: true,
  isRefreshing: false,
  leaderboard: null,
  errorMessage: null,
};

/**
 * Pure MVI controller for the standalone `/leaderboard` screen.
 *
 * Mirrors `LeaderboardViewModel.kt`: fetches `page = 1, pageSize = 50` via
 * `GetJourneyLeaderboardUseCase`, guards against overlapping requests with an
 * `isFetchingRef` ref, supports refresh/retry, and emits
 * `EVENT_LEADERBOARD_OPENED` on every load.
 */
export function useLeaderboardController(deps: UseLeaderboardControllerDeps) {
  const [state, setState] = useState<LeaderboardUiState>(INITIAL_STATE);
  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadLeaderboard = useCallback(async (isRefresh: boolean) => {
    // Concurrency guard: never allow overlapping requests to race the state.
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    depsRef.current.onAnalyticsEvent?.(LEADERBOARD_OPENED_EVENT);

    setState((prev) => ({
      ...prev,
      // Full-screen spinner only when there is no cached leaderboard yet;
      // otherwise a soft refresh keeps the current rankings visible.
      isLoading: prev.leaderboard === null,
      isRefreshing: isRefresh && prev.leaderboard !== null,
      errorMessage: null,
    }));

    try {
      const result = await depsRef.current.getJourneyLeaderboardUseCase.execute(
        LEADERBOARD_PAGE,
        LEADERBOARD_PAGE_SIZE,
      );

      if (!isMountedRef.current) return;

      if (!result.ok) {
        // The Persian error state is only surfaced when nothing is cached;
        // a failed soft refresh silently preserves the loaded rankings.
        const message = result.error.message || INITIAL_LOAD_ERROR;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isRefreshing: false,
          errorMessage: prev.leaderboard === null ? message : prev.errorMessage,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        isRefreshing: false,
        leaderboard: result.data,
        errorMessage: null,
      }));
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard(false);
  }, [loadLeaderboard]);

  const processIntent = useCallback(
    (intent: LeaderboardIntent) => {
      switch (intent.type) {
        case 'REFRESH':
          void loadLeaderboard(true);
          break;
        case 'BACK_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
      }
    },
    [loadLeaderboard],
  );

  return { uiState: state, processIntent };
}
