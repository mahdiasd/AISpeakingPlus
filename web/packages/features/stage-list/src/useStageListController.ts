import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  queryKeys,
  type GetCurrentAccessTierUseCase,
  type GetStagesPageUseCase,
} from '@aispeaking/domain';
import type { Stage, StageCatalogPage } from '@aispeaking/domain/models/stage';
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

export function useStageListController(deps: UseStageListControllerDeps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const stagesQuery = useInfiniteQuery<StageCatalogPage>({
    queryKey: queryKeys.stages.list,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const pageNum = typeof pageParam === 'number' ? pageParam : 1;
      const { getCurrentAccessTierUseCase, getStagesPageUseCase } = depsRef.current;
      const tier = await getCurrentAccessTierUseCase.execute();
      const result = await getStagesPageUseCase.execute(tier, pageNum, STAGE_LIST_PAGE_SIZE);
      if (!result.ok) {
        const fallback = pageNum === 1 ? INITIAL_LOAD_ERROR : LOAD_MORE_ERROR;
        throw new Error(result.error.message || fallback);
      }
      return result.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
  });

  const pages = stagesQuery.data?.pages;

  const derived = useMemo(() => {
    if (!pages || pages.length === 0) {
      return {
        stages: [] as Stage[],
        currentTier: 'GUEST' as const,
        totalStages: 0,
        completedStagesCount: 0,
        totalStarsEarned: 0,
        activeStageOrderIndex: null as number | null,
        page: 0,
        totalPages: 1,
        hasMore: false,
      };
    }

    let merged: Stage[] = [];
    let totalStages = 0;
    let completedStagesCount = 0;
    let totalStarsEarned = 0;
    let activeStageOrderIndex: number | null = null;
    for (const p of pages) {
      merged = mergeAndSortStages(merged, p.stages);
      totalStages = Math.max(totalStages, p.totalStages);
      completedStagesCount = Math.max(completedStagesCount, p.completedStagesCount);
      totalStarsEarned = Math.max(totalStarsEarned, p.totalStarsEarned);
      activeStageOrderIndex = p.activeStageOrderIndex ?? activeStageOrderIndex;
    }

    const lastPage = pages[pages.length - 1]!;
    return {
      stages: merged,
      currentTier: lastPage.currentTier,
      totalStages,
      completedStagesCount,
      totalStarsEarned,
      activeStageOrderIndex,
      page: lastPage.page,
      totalPages: lastPage.totalPages,
      hasMore: lastPage.hasMore && lastPage.page < lastPage.totalPages,
    };
  }, [pages]);

  const errorMessage =
    stagesQuery.isError && derived.stages.length === 0
      ? stagesQuery.error instanceof Error && stagesQuery.error.message
        ? stagesQuery.error.message
        : INITIAL_LOAD_ERROR
      : null;

  const uiState: StageListUiState = useMemo(
    () => ({
      isLoading: stagesQuery.isPending,
      isLoadingMore: stagesQuery.isFetchingNextPage,
      stages: derived.stages,
      currentTier: derived.currentTier,
      totalStages: derived.totalStages,
      completedStagesCount: derived.completedStagesCount,
      totalStarsEarned: derived.totalStarsEarned,
      activeStageOrderIndex: derived.activeStageOrderIndex,
      page: derived.page,
      totalPages: derived.totalPages,
      hasMore: derived.hasMore,
      errorMessage,
      loadMoreError,
      toastMessage,
    }),
    [stagesQuery.isPending, stagesQuery.isFetchingNextPage, derived, errorMessage, loadMoreError, toastMessage],
  );

  const uiStateRef = useRef(uiState);
  uiStateRef.current = uiState;

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const triggerLoadMore = useCallback(
    async (isRetry: boolean) => {
      const current = uiStateRef.current;
      if (current.isLoading || current.isLoadingMore) return;
      if (!current.hasMore || current.page >= current.totalPages) return;
      if (!isRetry && current.loadMoreError !== null) return;

      setLoadMoreError(null);
      const res = await stagesQuery.fetchNextPage();
      if (res.isError) {
        const message =
          res.error instanceof Error && res.error.message ? res.error.message : LOAD_MORE_ERROR;
        setLoadMoreError(message);
        setToastMessage(message);
      }
    },
    [stagesQuery],
  );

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
        setToastMessage(LOCKED_PREVIOUS_TOAST);
        break;
    }
  }, []);

  const processIntent = useCallback(
    (intent: StageListIntent) => {
      switch (intent.type) {
        case 'LOAD_INITIAL':
        case 'REFRESH':
          setLoadMoreError(null);
          void stagesQuery.refetch().then((res) => {
            if (res.isError && uiStateRef.current.stages.length > 0) {
              const message =
                res.error instanceof Error && res.error.message
                  ? res.error.message
                  : INITIAL_LOAD_ERROR;
              setToastMessage(message);
            }
          });
          break;
        case 'LOAD_MORE':
          void triggerLoadMore(false);
          break;
        case 'RETRY_LOAD_MORE':
          void triggerLoadMore(true);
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
          setToastMessage(null);
          break;
      }
    },
    [handleStageClick, stagesQuery, triggerLoadMore],
  );

  return { uiState, processIntent };
}
