import { describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { okResult } from '@aispeaking/domain/models/dataResult';
import type { HomeStagesWindow, Stage } from '@aispeaking/domain/models/stage';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { SendOtpUseCase, VerifyOtpUseCase } from '@aispeaking/domain/usecases/authUseCases';
import type { GetDueCardsCountUseCase } from '@aispeaking/domain/usecases/leitnerUseCases';
import type { GetCurrentAccessTierUseCase } from '@aispeaking/domain';
import type {
  GetHomeStagesUseCase,
  GetStageDetailUseCase,
  SyncGuestProgressUseCase,
} from '@aispeaking/domain/usecases/stageUseCases';
import type { CheckSubscriptionStatusUseCase } from '@aispeaking/domain/usecases/subscriptionUseCases';
import type { HomeEffect } from '../HomeContract.js';
import { HomeScreen } from '../HomeScreen.js';
import { useHomeController, type UseHomeControllerDeps } from '../useHomeController.js';

function makeStage(overrides: Partial<Stage> = {}): Stage {
  return {
    id: 'stage-1',
    orderIndex: 1,
    seasonNumber: 1,
    seasonTitleFa: 'فصل اول',
    phaseNumber: 1,
    phaseTitleFa: 'فاز ۱',
    title: 'Arrival at Heathrow',
    titleFa: 'ورود به فرودگاه هیترو',
    briefing: 'Passport control',
    briefingFa: 'کنترل گذرنامه در فرودگاه',
    targetObjective: 'Answer border officer',
    targetObjectiveFa: 'پاسخ به سوالات افسر مهاجرت',
    characterBehavior: null,
    backgroundUrl: 'https://example.com/stage1.jpg',
    characterName: 'Sarah Jenkins',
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

function createDeps(
  homeWindow: HomeStagesWindow,
  overrides: Partial<UseHomeControllerDeps> = {},
): {
  deps: UseHomeControllerDeps;
  onEffect: ReturnType<typeof vi.fn<(effect: HomeEffect) => void>>;
  getHomeExecute: ReturnType<typeof vi.fn>;
  subExecute: ReturnType<typeof vi.fn>;
  leitnerExecute: ReturnType<typeof vi.fn>;
  syncExecute: ReturnType<typeof vi.fn>;
} {
  const onEffect = vi.fn<(effect: HomeEffect) => void>();
  const getHomeExecute = vi.fn().mockResolvedValue(okResult(homeWindow));
  const subExecute = vi
    .fn()
    .mockResolvedValue(okResult({ isSubscriber: true, remainingDays: 40 }));
  const leitnerExecute = vi.fn().mockResolvedValue(okResult(5));
  const syncExecute = vi.fn().mockResolvedValue(okResult([]));

  const deps: UseHomeControllerDeps = {
    getHomeStagesUseCase: { execute: getHomeExecute } as unknown as GetHomeStagesUseCase,
    getStageDetailUseCase: {
      execute: vi.fn().mockResolvedValue(okResult(makeStage())),
    } as unknown as GetStageDetailUseCase,
    getCurrentAccessTierUseCase: {
      execute: vi.fn().mockResolvedValue(homeWindow.currentTier),
    } as unknown as GetCurrentAccessTierUseCase,
    checkSubscriptionStatusUseCase: {
      execute: subExecute,
    } as unknown as CheckSubscriptionStatusUseCase,
    getDueCardsCountUseCase: {
      execute: leitnerExecute,
    } as unknown as GetDueCardsCountUseCase,
    sendOtpUseCase: {
      execute: vi.fn().mockResolvedValue(okResult(120)),
    } as unknown as SendOtpUseCase,
    verifyOtpUseCase: {
      execute: vi.fn().mockResolvedValue(
        okResult({
          id: 'u1',
          mobile: '09123456789',
          name: 'Ali',
          avatarUrl: null,
        }),
      ),
    } as unknown as VerifyOtpUseCase,
    syncGuestProgressUseCase: {
      execute: syncExecute,
    } as unknown as SyncGuestProgressUseCase,
    authRepository: {
      getCurrentUser: vi.fn().mockResolvedValue(null),
      fetchCurrentUserRemote: vi.fn().mockResolvedValue(okResult({ id: 'u1', mobile: '0912' })),
    } as unknown as AuthRepository,
    guideRepository: {
      isGuideCompleted: vi.fn().mockReturnValue(true),
      markGuideCompleted: vi.fn(),
    } as unknown as GuideRepository,
    onEffect,
    ...overrides,
  };

  return { deps, onEffect, getHomeExecute, subExecute, leitnerExecute, syncExecute };
}

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
}

function Harness({
  deps,
  queryClient,
}: {
  readonly deps: UseHomeControllerDeps;
  readonly queryClient?: QueryClient;
}) {
  const client = queryClient ?? createTestQueryClient();
  return (
    <QueryClientProvider client={client}>
      <HarnessInner deps={deps} />
    </QueryClientProvider>
  );
}

function HarnessInner({ deps }: { readonly deps: UseHomeControllerDeps }) {
  const { uiState, processIntent } = useHomeController(deps);
  return (
    <>
      <HomeScreen uiState={uiState} onIntent={processIntent} />
      <button
        type="button"
        data-testid="complete-stage-1"
        onClick={() =>
          processIntent({ type: 'COMPLETE_STAGE_LOCALLY', stageId: 'stage-1', stars: 3 })
        }
      >
        complete
      </button>
    </>
  );
}

describe('HomeScreen & useHomeController', () => {
  it('isolates guest users from authenticated endpoints and shows پلاس شو ✨', async () => {
    const { deps, subExecute, leitnerExecute } = createDeps({
      currentTier: 'GUEST',
      totalStages: 15,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-1', orderIndex: 1 })],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('ورود به فرودگاه هیترو')).toBeInTheDocument();
    });

    expect(screen.getByText('پلاس شو ✨')).toBeInTheDocument();
    expect(subExecute).not.toHaveBeenCalled();
    expect(leitnerExecute).not.toHaveBeenCalled();
  });

  it('promotes next buffered stage locally without refetching when buffer has upcoming stages', async () => {
    const { deps, getHomeExecute } = createDeps({
      currentTier: 'GUEST',
      totalStages: 15,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [
        makeStage({ id: 'stage-1', orderIndex: 1, titleFa: 'مرحله اول تست' }),
        makeStage({
          id: 'stage-2',
          orderIndex: 2,
          titleFa: 'مرحله دوم تست',
          lockStatus: 'LOCKED_REGISTRATION',
        }),
      ],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('مرحله اول تست')).toBeInTheDocument();
    });
    expect(getHomeExecute).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('complete-stage-1'));

    await waitFor(() => {
      expect(screen.getByText('مرحله دوم تست')).toBeInTheDocument();
    });
    expect(getHomeExecute).toHaveBeenCalledTimes(1);
    expect(screen.getByText('ثبت‌نام / ورود')).toBeInTheDocument();
  });

  it('shows completion banner and does not refetch when hasMoreUpcoming is false and all stages completed', async () => {
    const { deps, getHomeExecute } = createDeps({
      currentTier: 'SUBSCRIBER',
      totalStages: 1,
      completedStagesCount: 1,
      totalStarsEarned: 3,
      hasMoreUpcoming: false,
      stages: [
        makeStage({
          id: 'stage-1',
          orderIndex: 1,
          userProgress: {
            id: 'prog-1',
            userId: 'user-1',
            stageId: 'stage-1',
            stars: 3,
            bestScore: 98,
            repeatCount: 1,
            completedAt: '2026-11-29T10:00:00Z',
            updatedAt: '2026-11-29T10:00:00Z',
          },
        }),
      ],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('آفرین! تمام مراحل فعلی رو کامل کردی 🎉')).toBeInTheDocument();
    });
    expect(getHomeExecute).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('۴۰ روز اشتراک')).toBeInTheDocument();
  });

  it('opens StageBriefingDialog on UNLOCKED stage and navigates to chat on start', async () => {
    const { deps, onEffect } = createDeps({
      currentTier: 'GUEST',
      totalStages: 10,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-1', lockStatus: 'UNLOCKED' })],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('شروع مرحله')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('شروع مرحله'));
    expect(screen.getByText(/هدف:/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'بستن' })).toBeInTheDocument();
    const startButtons = screen.getAllByText('شروع مرحله');
    expect(startButtons).toHaveLength(2);

    fireEvent.click(startButtons[1]!);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_CHAT', stageId: 'stage-1' });
  });

  it('handles LOCKED_SUBSCRIPTION and LOCKED_PREVIOUS_STAGE CTAs correctly', async () => {
    const { deps, onEffect } = createDeps({
      currentTier: 'REGISTERED_FREE',
      totalStages: 10,
      completedStagesCount: 1,
      totalStarsEarned: 3,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-3', orderIndex: 3, lockStatus: 'LOCKED_SUBSCRIPTION' })],
    });

    const { unmount } = render(<Harness deps={deps} />);
    await waitFor(() => {
      expect(screen.getByText('باز کردن با اشتراک')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('باز کردن با اشتراک'));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
    unmount();
    cleanup();

    const prevLocked = createDeps({
      currentTier: 'REGISTERED_FREE',
      totalStages: 10,
      completedStagesCount: 1,
      totalStarsEarned: 3,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-4', orderIndex: 4, lockStatus: 'LOCKED_PREVIOUS_STAGE' })],
    });
    render(<Harness deps={prevLocked.deps} />);
    await waitFor(() => {
      expect(screen.getByText('اول مرحله قبل رو تموم کن')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('اول مرحله قبل رو تموم کن'));
    expect(
      screen.getByText('برای باز شدن این مرحله، مرحله قبل را تکمیل کنید.'),
    ).toBeInTheDocument();
  });

  it('completes in-place registration via RegisterBottomSheet and syncs guest progress', async () => {
    const { deps, syncExecute, getHomeExecute } = createDeps({
      currentTier: 'GUEST',
      totalStages: 10,
      completedStagesCount: 1,
      totalStarsEarned: 3,
      hasMoreUpcoming: true,
      stages: [
        makeStage({
          id: 'stage-2',
          orderIndex: 2,
          titleFa: 'سفارش قهوه',
          lockStatus: 'LOCKED_REGISTRATION',
        }),
      ],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('ثبت‌نام / ورود')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('ثبت‌نام / ورود'));
    expect(screen.getByText('برای ادامه ماجراجویی وارد شو')).toBeInTheDocument();

    const phoneInput = screen.getByPlaceholderText('09123456789');
    fireEvent.change(phoneInput, { target: { value: '۰۹۱۵۲۴۱۳۴۹۸' } });
    fireEvent.click(screen.getByText('ارسال کد تایید'));

    await waitFor(() => {
      expect(screen.getByText('کد تایید رو وارد کن')).toBeInTheDocument();
    });

    const otpInput = screen.getByPlaceholderText('•••••');
    fireEvent.change(otpInput, { target: { value: '87799' } });
    await act(async () => {
      fireEvent.click(screen.getByText('تایید و باز کردن مرحله'));
    });

    await waitFor(() => {
      expect(syncExecute).toHaveBeenCalledTimes(1);
    });
    expect(getHomeExecute).toHaveBeenCalledTimes(2);
    expect(screen.getByText('ثبت‌نام با موفقیت انجام شد و مرحله ۲ باز شد!')).toBeInTheDocument();
  });

  it('renders "همه مرحله‌ها" without count and resolves preset avatar keys in Top HUD', async () => {
    const { deps } = createDeps({
      currentTier: 'REGISTERED_FREE',
      totalStages: 10,
      completedStagesCount: 4,
      totalStarsEarned: 12,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-2', orderIndex: 2 })],
    });

    deps.authRepository.getCurrentUser = vi.fn().mockResolvedValue({
      id: 'u-1',
      phoneNumber: '09152413498',
      nickName: 'مهدی',
      avatar: 'avatar_g3',
      languageLevel: 'B1',
      isGuest: false,
      totalStars: 12,
      score: 120,
      completedStagesCount: 4,
      subscription: { isSubscriber: false, remainingDays: 0, planTitleFa: null, expiresAt: null },
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('همه مرحله‌ها')).toBeInTheDocument();
    });

    expect(screen.queryByText(/همه مرحله‌ها \(/)).not.toBeInTheDocument();

    await waitFor(() => {
      const avatarImg = screen.getByAltText('User') as HTMLImageElement;
      expect(avatarImg.getAttribute('src')).toBeTruthy();
      expect(avatarImg.getAttribute('src')).not.toBe('avatar_g3');
    });
  });

  it('navigates directly to /leaderboard when clicking the stars badge without opening a sheet', async () => {
    const { deps, onEffect } = createDeps({
      currentTier: 'REGISTERED_FREE',
      totalStages: 10,
      completedStagesCount: 4,
      totalStarsEarned: 17,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-1', orderIndex: 1 })],
    });

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('۱۷')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('۱۷').closest('button')!);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_LEADERBOARD' });
  });

  it('renders cached home stages immediately on remount without showing loading state', async () => {
    const queryClient = createTestQueryClient();
    const { deps, getHomeExecute } = createDeps({
      currentTier: 'GUEST',
      totalStages: 15,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [makeStage({ id: 'stage-1', orderIndex: 1, titleFa: 'مرحله کش‌شده' })],
    });

    const firstRender = render(<Harness deps={deps} queryClient={queryClient} />);
    await waitFor(() => {
      expect(screen.getByText('مرحله کش‌شده')).toBeInTheDocument();
    });
    expect(getHomeExecute).toHaveBeenCalledTimes(1);

    firstRender.unmount();

    render(<Harness deps={deps} queryClient={queryClient} />);
    expect(screen.getByText('مرحله کش‌شده')).toBeInTheDocument();
    expect(screen.queryByText('در حال آماده‌سازی ماجراجویی تو…')).not.toBeInTheDocument();
    expect(getHomeExecute).toHaveBeenCalledTimes(1);
  });
});
