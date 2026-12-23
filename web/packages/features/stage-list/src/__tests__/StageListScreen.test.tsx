import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createAppError } from '@aispeaking/domain/models/error';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { Stage, StageCatalogPage } from '@aispeaking/domain/models/stage';
import type { GetCurrentAccessTierUseCase, GetStagesPageUseCase } from '@aispeaking/domain';
import type { StageListEffect } from '../StageListContract.js';
import { StageListScreen } from '../StageListScreen.js';
import {
  useStageListController,
  type StageListAnalyticsHandler,
  type UseStageListControllerDeps,
} from '../useStageListController.js';

function makeStage(index: number, overrides: Partial<Stage> = {}): Stage {
  return {
    id: `stage-${index}`,
    orderIndex: index,
    seasonNumber: 1,
    seasonTitleFa: 'فصل اول: روزهای آغازین در لندن',
    phaseNumber: index <= 20 ? 1 : 2,
    phaseTitleFa: index <= 20 ? 'ورود و مستقر شدن' : 'گشت‌وگذار در شهر',
    title: `Stage ${index}`,
    titleFa: `مرحله ${index}`,
    briefing: `Briefing ${index}`,
    briefingFa: `توضیح مرحله ${index}`,
    targetObjective: `Objective ${index}`,
    targetObjectiveFa: `هدف مرحله ${index}`,
    characterBehavior: null,
    backgroundUrl: `https://example.com/stage-${index}.jpg`,
    characterName: `Partner ${index}`,
    characterAvatarUrl: null,
    characterGender: 'Woman',
    voiceId: null,
    initialSpeaker: 'Model',
    maxTurns: 12,
    lockStatus: 'UNLOCKED',
    userProgress: null,
    ...overrides,
  };
}

function makePage(
  stages: readonly Stage[],
  overrides: Partial<StageCatalogPage> = {},
): StageCatalogPage {
  return {
    currentTier: 'REGISTERED_FREE',
    stages,
    totalStages: stages.length,
    completedStagesCount: stages.filter((s) => (s.userProgress?.stars ?? 0) > 0).length,
    totalStarsEarned: stages.reduce((sum, s) => sum + (s.userProgress?.stars ?? 0), 0),
    activeStageOrderIndex:
      stages.find((s) => (s.userProgress?.stars ?? 0) === 0)?.orderIndex ?? null,
    page: 1,
    totalPages: 1,
    totalItems: stages.length,
    hasMore: false,
    ...overrides,
  };
}

type MockObserverEntry = {
  isIntersecting: boolean;
  target: Element;
};

let observerCallback: ((entries: MockObserverEntry[]) => void) | null = null;
let observeSpy = vi.fn();
let disconnectSpy = vi.fn();

function triggerSentinelIntersect(isIntersecting = true) {
  const sentinel = screen.queryByTestId('stage-list-sentinel');
  if (!sentinel || !observerCallback) return;
  act(() => {
    observerCallback?.([{ isIntersecting, target: sentinel }]);
  });
}

function createControllerDeps(
  getStagesPageExecute: ReturnType<typeof vi.fn>,
  overrides: Partial<UseStageListControllerDeps> = {},
) {
  const onEffect = vi.fn<(effect: StageListEffect) => void>();
  const onAnalyticsEvent = vi.fn<StageListAnalyticsHandler>();

  const deps: UseStageListControllerDeps = {
    getStagesPageUseCase: {
      execute: getStagesPageExecute,
    } as unknown as GetStagesPageUseCase,
    getCurrentAccessTierUseCase: {
      execute: vi.fn().mockResolvedValue('REGISTERED_FREE'),
    } as unknown as GetCurrentAccessTierUseCase,
    onEffect,
    onAnalyticsEvent,
    ...overrides,
  };

  return { deps, onEffect, onAnalyticsEvent };
}

function HarnessInner({ deps }: { readonly deps: UseStageListControllerDeps }) {
  const { uiState, processIntent } = useStageListController(deps);
  return <StageListScreen uiState={uiState} onIntent={processIntent} />;
}

function Harness({ deps }: { readonly deps: UseStageListControllerDeps }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <HarnessInner deps={deps} />
    </QueryClientProvider>
  );
}

describe('StageListScreen & useStageListController', () => {
  beforeEach(() => {
    observerCallback = null;
    observeSpy = vi.fn();
    disconnectSpy = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();

    class MockIntersectionObserver {
      constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
        observerCallback = cb as unknown as (entries: MockObserverEntry[]) => void;
      }
      observe = observeSpy;
      disconnect = disconnectSpy;
      unobserve = vi.fn();
      takeRecords = vi.fn().mockReturnValue([]);
      root = null;
      rootMargin = '240px';
      thresholds = [0];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    cleanup();
  });

  it('loads page 1 of 40 stages, renders aggregate stats, groups by phase, and auto-scrolls to active stage', async () => {
    const first40 = Array.from({ length: 40 }, (_, i) => {
      const idx = i + 1;
      if (idx <= 5) {
        return makeStage(idx, {
          userProgress: {
            id: `p-${idx}`,
            userId: 'u1',
            stageId: `stage-${idx}`,
            stars: 3,
            bestScore: 95,
            repeatCount: 1,
            completedAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        });
      }
      return makeStage(idx);
    });

    const getStagesPageExecute = vi.fn().mockResolvedValue(
      okResult(
        makePage(first40, {
          totalStages: 65,
          completedStagesCount: 5,
          totalStarsEarned: 15,
          activeStageOrderIndex: 6,
          page: 1,
          totalPages: 2,
          totalItems: 65,
          hasMore: true,
        }),
      ),
    );
    const { deps } = createControllerDeps(getStagesPageExecute);

    render(<Harness deps={deps} />);

    expect(screen.getByText('در حال بارگذاری مرحله‌های ماجراجویی…')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('مرحله 1')).toBeInTheDocument();
    });

    expect(getStagesPageExecute).toHaveBeenCalledTimes(1);
    expect(getStagesPageExecute).toHaveBeenCalledWith('REGISTERED_FREE', 1, 40);
    expect(screen.getByText('همه مراحل')).toBeInTheDocument();
    expect(screen.getByText('۱۵ / ۱۹۵')).toBeInTheDocument();
    expect(screen.getByText('از ۶۵ مرحله تکمیل شده')).toBeInTheDocument();
    expect(screen.getByText('٪۷')).toBeInTheDocument();
    expect(screen.getByText('فاز ۱')).toBeInTheDocument();
    expect(screen.getByText('فاز ۲')).toBeInTheDocument();
    expect(screen.getByText('مرحله فعلی تو')).toBeInTheDocument();
    expect(screen.getByText('ادامه مکالمه')).toBeInTheDocument();

    const activeRow = document.querySelector('[data-active-stage="true"]');
    expect(activeRow).toHaveAttribute('data-stage-id', 'stage-6');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    const ltrName = screen.getByText('Partner 6');
    expect(ltrName.getAttribute('dir')).toBe('ltr');
    expect(ltrName.style.unicodeBidi).toBe('isolate');
  });

  it('shows initial error state and retries on تلاش دوباره', async () => {
    const getStagesPageExecute = vi
      .fn()
      .mockResolvedValueOnce(errResult(createAppError('NETWORK_UNAVAILABLE', 'خطای شبکه آزمایشی')))
      .mockResolvedValueOnce(okResult(makePage([makeStage(1)])));

    const { deps } = createControllerDeps(getStagesPageExecute);
    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('خطای شبکه آزمایشی')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'تلاش دوباره' }));

    await waitFor(() => {
      expect(screen.getByText('مرحله 1')).toBeInTheDocument();
    });
    expect(getStagesPageExecute).toHaveBeenCalledTimes(2);
  });

  it('automatically loads page 2 when sentinel intersects, deduplicates by id, and stops at end of catalog', async () => {
    const page1Stages = Array.from({ length: 40 }, (_, i) => makeStage(i + 1));
    const page2Stages = [
      makeStage(40), // overlapping id to test deduplication
      makeStage(41, { phaseNumber: 2, phaseTitleFa: 'گشت‌وگذار در شهر' }),
      makeStage(42, { phaseNumber: 3, phaseTitleFa: 'چالش‌های جدید' }),
    ];

    let resolvePage2!: (value: ReturnType<typeof okResult<StageCatalogPage>>) => void;
    const page2Promise = new Promise<ReturnType<typeof okResult<StageCatalogPage>>>((resolve) => {
      resolvePage2 = resolve;
    });

    const getStagesPageExecute = vi
      .fn()
      .mockResolvedValueOnce(
        okResult(
          makePage(page1Stages, {
            totalStages: 42,
            completedStagesCount: 0,
            totalStarsEarned: 0,
            activeStageOrderIndex: 1,
            page: 1,
            totalPages: 2,
            totalItems: 42,
            hasMore: true,
          }),
        ),
      )
      .mockReturnValueOnce(page2Promise);

    const { deps } = createControllerDeps(getStagesPageExecute);
    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('مرحله 40')).toBeInTheDocument();
    });

    // Trigger intersection twice rapidly; second call must be blocked by in-flight guard
    triggerSentinelIntersect(true);
    triggerSentinelIntersect(true);

    await waitFor(() => {
      expect(getStagesPageExecute).toHaveBeenCalledTimes(2);
    });
    expect(getStagesPageExecute).toHaveBeenLastCalledWith('REGISTERED_FREE', 2, 40);
    expect(await screen.findByText('در حال بارگذاری مرحله‌های بیشتر…')).toBeInTheDocument();

    await act(async () => {
      resolvePage2(
        okResult(
          makePage(page2Stages, {
            totalStages: 42,
            completedStagesCount: 0,
            totalStarsEarned: 0,
            activeStageOrderIndex: 1,
            page: 2,
            totalPages: 2,
            totalItems: 42,
            hasMore: false,
          }),
        ),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('مرحله 42')).toBeInTheDocument();
    });

    // Deduplicated stage-40 appears only once
    expect(screen.getAllByText('مرحله 40')).toHaveLength(1);
    expect(screen.getByText('فاز ۳')).toBeInTheDocument();

    // Subsequent intersection at end of catalog does NOT fire page 3
    triggerSentinelIntersect(true);
    expect(getStagesPageExecute).toHaveBeenCalledTimes(2);
  });

  it('shows non-blocking retry control if loadMore fails and recovers on click', async () => {
    const getStagesPageExecute = vi
      .fn()
      .mockResolvedValueOnce(
        okResult(
          makePage([makeStage(1)], {
            totalStages: 2,
            page: 1,
            totalPages: 2,
            totalItems: 2,
            hasMore: true,
          }),
        ),
      )
      .mockResolvedValueOnce(errResult(createAppError('INTERNAL_SERVER', 'خطا در صفحه ۲')))
      .mockResolvedValueOnce(
        okResult(
          makePage([makeStage(2)], {
            totalStages: 2,
            page: 2,
            totalPages: 2,
            totalItems: 2,
            hasMore: false,
          }),
        ),
      );

    const { deps } = createControllerDeps(getStagesPageExecute);
    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('مرحله 1')).toBeInTheDocument();
    });

    triggerSentinelIntersect(true);

    await waitFor(() => {
      expect(screen.getAllByText('خطا در صفحه ۲').length).toBeGreaterThanOrEqual(1);
    });

    // Existing stages remain visible and automatic intersect will not spam requests
    expect(screen.getByText('مرحله 1')).toBeInTheDocument();
    triggerSentinelIntersect(true);
    expect(getStagesPageExecute).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'تلاش دوباره' }));

    await waitFor(() => {
      expect(screen.getByText('مرحله 2')).toBeInTheDocument();
    });
    expect(getStagesPageExecute).toHaveBeenCalledTimes(3);
  });

  it('routes according to lockStatus, logs analytics, handles back navigation, and auto-dismisses prerequisite toast after 3.5s', async () => {
    const completedPhaseStage = makeStage(1, {
      phaseNumber: 1,
      phaseTitleFa: 'فاز تکمیل‌شده',
      lockStatus: 'UNLOCKED',
      userProgress: {
        id: 'p1',
        userId: 'u1',
        stageId: 'stage-1',
        stars: 3,
        bestScore: 98,
        repeatCount: 2,
        completedAt: '2026-11-29T10:00:00Z',
        updatedAt: '2026-11-29T10:00:00Z',
      },
    });
    const activeStage = makeStage(2, {
      phaseNumber: 2,
      phaseTitleFa: 'فاز جاری',
      lockStatus: 'UNLOCKED',
    });
    const subLockedStage = makeStage(3, {
      phaseNumber: 2,
      phaseTitleFa: 'فاز جاری',
      lockStatus: 'LOCKED_SUBSCRIPTION',
    });
    const regLockedStage = makeStage(4, {
      phaseNumber: 2,
      phaseTitleFa: 'فاز جاری',
      lockStatus: 'LOCKED_REGISTRATION',
    });
    const prevLockedStage = makeStage(5, {
      phaseNumber: 2,
      phaseTitleFa: 'فاز جاری',
      lockStatus: 'LOCKED_PREVIOUS_STAGE',
    });

    const getStagesPageExecute = vi.fn().mockResolvedValue(
      okResult(
        makePage(
          [completedPhaseStage, activeStage, subLockedStage, regLockedStage, prevLockedStage],
          {
            totalStages: 5,
            completedStagesCount: 1,
            totalStarsEarned: 3,
            activeStageOrderIndex: 2,
            page: 1,
            totalPages: 1,
            totalItems: 5,
            hasMore: false,
          },
        ),
      ),
    );

    const { deps, onEffect, onAnalyticsEvent } = createControllerDeps(getStagesPageExecute);
    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('مرحله 1')).toBeInTheDocument();
    });

    expect(screen.getByText('تکمیل شد ✨')).toBeInTheDocument();
    expect(screen.getByText('بهترین امتیاز: ۹۸')).toBeInTheDocument();
    expect(screen.getByText('تکرار مرحله')).toBeInTheDocument();
    expect(screen.getByText('ویژه اشتراک')).toBeInTheDocument();
    expect(screen.getByText('ورود به حساب')).toBeInTheDocument();
    expect(screen.getByText('قفل')).toBeInTheDocument();

    // Back button
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });

    // UNLOCKED -> chat + stage_opened
    fireEvent.click(screen.getByText('مرحله 2').closest('button')!);
    expect(onAnalyticsEvent).toHaveBeenCalledWith('stage_opened', {
      stage_id: 'stage-2',
      stage_title: 'Stage 2',
      stage_order: 2,
    });
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_CHAT', stageId: 'stage-2' });

    // LOCKED_SUBSCRIPTION -> subscription + stage_locked_click
    fireEvent.click(screen.getByText('مرحله 3').closest('button')!);
    expect(onAnalyticsEvent).toHaveBeenCalledWith('stage_locked_click', {
      stage_id: 'stage-3',
      stage_title: 'Stage 3',
      stage_order: 3,
      lock_status: 'LOCKED_SUBSCRIPTION',
    });
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_SUBSCRIPTION' });

    // LOCKED_REGISTRATION -> login + stage_locked_click
    fireEvent.click(screen.getByText('مرحله 4').closest('button')!);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_LOGIN' });

    // LOCKED_PREVIOUS_STAGE -> 3.5s toast without navigating
    vi.useFakeTimers();
    fireEvent.click(screen.getByText('مرحله 5').closest('button')!);
    expect(onAnalyticsEvent).toHaveBeenCalledWith('stage_locked_click', {
      stage_id: 'stage-5',
      stage_title: 'Stage 5',
      stage_order: 5,
      lock_status: 'LOCKED_PREVIOUS_STAGE',
    });
    expect(
      screen.getByText('برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی.'),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3500);
    });
    expect(
      screen.queryByText('برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی.'),
    ).not.toBeInTheDocument();
  });
});
