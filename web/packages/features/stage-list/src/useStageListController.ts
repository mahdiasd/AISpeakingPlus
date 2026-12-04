import { useCallback, useEffect, useRef, useState } from 'react';
import type { GetCurrentAccessTierUseCase, GetStagesPageUseCase } from '@aispeaking/domain';
import type { Stage } from '@aispeaking/domain/models/stage';
import {
  STAGE_LIST_PAGE_SIZE,
  type StageListEffect,
  type StageListIntent,
  type StageListUiState,
} from './StageListContract.js';

const LOCKED_PREVIOUS_TOAST = 'برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی.';
const INITIAL_LOAD_ERROR = 'خطا در دریافت مراحل. لطفاً دوباره تلاش کنید.';
const LOAD_MORE_ERROR = 'خطا در بارگذاری مراحل بیشتر. دوباره تلاش کنید.';

export type StageListAnalyticsHandler = (
  eventName: 'stage_opened' | 'stage_locked_click',
  params: Readonly<Record<string, string | number>>,
) => void;

export interface UseStageListControllerDeps {
  readonly getStagesPageUseCase: GetStagesPageUseCase;
  readonly getCurrentAccessTierUseCase: GetCurrentAccessTierUseCase;
  readonly onEffect: (effect: StageListEffect) => void;
  readonly onAnalyticsEvent?: StageListAnalyticsHandler;
}

function mergeAndSortStages(existing: readonly Stage[], incoming: readonly Stage[]): Stage[] {
  const byId = new Map<string, Stage>();
  for (const stage of existing) {
    byId.set(stage.id, stage);
  }
  for (const stage of incoming) {
    byId.set(stage.id, stage);
  }
  return Array.from(byId.values()).sort((a, b) => a.orderIndex - b.orderIndex);
}

const INITIAL_STATE: StageListUiState = {
  isLoading: true,
  isLoadingMore: false,
  stages: [],
  currentTier: 'GUEST',
  totalStages: 0,
  completedStagesCount: 0,
  totalStarsEarned: 0,
  activeStageOrderIndex: null,
  page: 0,
  totalPages: 1,
  hasMore: false,
  errorMessage: null,
  loadMoreError: null,
  toastMessage: null,
};

export function useStageListController(deps: UseStageListControllerDeps) {
  const [state, setState] = useState<StageListUiState>(INITIAL_STATE);
  const isFetchingRef = useRef(false);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(state);
  stateRef.current = state;

  const loadInitial = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    setState((prev) => ({
      ...prev,
      isLoading: prev.stages.length === 0,
      isLoadingMore: false,
      errorMessage: null,
      loadMoreError: null,
    }));

    try {
      const { getCurrentAccessTierUseCase, getStagesPageUseCase } = depsRef.current;
      const tier = await getCurrentAccessTierUseCase.execute();
      const result = await getStagesPageUseCase.execute(tier, 1, STAGE_LIST_PAGE_SIZE);

      if (!result.ok) {
        const message = result.error.message || INITIAL_LOAD_ERROR;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage: prev.stages.length === 0 ? message : null,
          toastMessage: prev.stages.length > 0 ? message : prev.toastMessage,
        }));
        return;
      }

      const pageData = result.data;
      const sorted = mergeAndSortStages([], pageData.stages);

      setState((prev) => ({
        ...prev,
        isLoading: false,
        isLoadingMore: false,
        stages: sorted,
        currentTier: pageData.currentTier,
        totalStages: pageData.totalStages,
        completedStagesCount: pageData.completedStagesCount,
        totalStarsEarned: pageData.totalStarsEarned,
        activeStageOrderIndex: pageData.activeStageOrderIndex,
        page: pageData.page,
        totalPages: pageData.totalPages,
        hasMore: pageData.hasMore && pageData.page < pageData.totalPages,
        errorMessage: null,
        loadMoreError: null,
      }));
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(async (isRetry: boolean) => {
    const current = stateRef.current;
    if (isFetchingRef.current) return;
    if (current.isLoading || current.isLoadingMore) return;
    if (!current.hasMore || current.page >= current.totalPages) return;
    if (!isRetry && current.loadMoreError !== null) return;

    isFetchingRef.current = true;
    const nextPage = current.page + 1;

    setState((prev) => ({
      ...prev,
      isLoadingMore: true,
      loadMoreError: null,
    }));

    try {
      const result = await depsRef.current.getStagesPageUseCase.execute(
        current.currentTier,
        nextPage,
        STAGE_LIST_PAGE_SIZE,
      );

      if (!result.ok) {
        const message = result.error.message || LOAD_MORE_ERROR;
        setState((prev) => ({
          ...prev,
          isLoadingMore: false,
          loadMoreError: message,
          toastMessage: message,
        }));
        return;
      }

      const pageData = result.data;
      setState((prev) => ({
        ...prev,
        isLoadingMore: false,
        stages: mergeAndSortStages(prev.stages, pageData.stages),
        currentTier: pageData.currentTier,
        totalStages: Math.max(prev.totalStages, pageData.totalStages),
        completedStagesCount: Math.max(prev.completedStagesCount, pageData.completedStagesCount),
        totalStarsEarned: Math.max(prev.totalStarsEarned, pageData.totalStarsEarned),
        activeStageOrderIndex:
          pageData.activeStageOrderIndex ?? prev.activeStageOrderIndex,
        page: pageData.page,
        totalPages: pageData.totalPages,
        hasMore: pageData.hasMore && pageData.page < pageData.totalPages,
        loadMoreError: null,
      }));
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!state.toastMessage) return;
    const timer = setTimeout(() => {
      setState((prev) => ({ ...prev, toastMessage: null }));
    }, 3500);
    return () => clearTimeout(timer);
  }, [state.toastMessage]);

  const handleStageClick = useCallback((stage: Stage) => {
    const { onAnalyticsEvent, onEffect } = depsRef.current;

    if (stage.lockStatus === 'UNLOCKED') {
      onAnalyticsEvent?.('stage_opened', {
        stage_id: stage.id,
        stage_title: stage.title,
        stage_order: stage.orderIndex,
      });
      onEffect({ type: 'NAVIGATE_TO_CHAT', stageId: stage.id });
      return;
    }

    onAnalyticsEvent?.('stage_locked_click', {
      stage_id: stage.id,
      stage_title: stage.title,
      stage_order: stage.orderIndex,
      lock_status: stage.lockStatus,
    });

    switch (stage.lockStatus) {
      case 'LOCKED_SUBSCRIPTION':
        onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
        break;
      case 'LOCKED_REGISTRATION':
        onEffect({ type: 'NAVIGATE_TO_LOGIN' });
        break;
      case 'LOCKED_PREVIOUS_STAGE':
        setState((prev) => ({
          ...prev,
          toastMessage: LOCKED_PREVIOUS_TOAST,
        }));
        break;
    }
  }, []);

  const processIntent = useCallback(
    (intent: StageListIntent) => {
      switch (intent.type) {
        case 'LOAD_INITIAL':
        case 'REFRESH':
          void loadInitial();
          break;
        case 'LOAD_MORE':
          void loadMore(false);
          break;
        case 'RETRY_LOAD_MORE':
          void loadMore(true);
          break;
        case 'STAGE_CLICKED':
          handleStageClick(intent.stage);
          break;
        case 'BACK_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
        case 'OPEN_LEADERBOARD':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LEADERBOARD' });
          break;
        case 'DISMISS_TOAST':
          setState((prev) => ({ ...prev, toastMessage: null }));
          break;
      }
    },
    [handleStageClick, loadInitial, loadMore],
  );

  return { uiState: state, processIntent };
}
