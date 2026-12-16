import { describe, expect, it, vi } from 'vitest';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { HomeStagesWindow, Stage, StageCatalogPage } from '../models/stage.js';
import type { AuthRepository } from '../repositories/authRepository.js';
import type { LeaderboardRepository } from '../repositories/leaderboardRepository.js';
import type { LeitnerRepository } from '../repositories/leitnerRepository.js';
import type { StageRepository } from '../repositories/stageRepository.js';
import type { SubscriptionRepository } from '../repositories/subscriptionRepository.js';
import { GetJourneyLeaderboardUseCase } from '../usecases/leaderboardUseCases.js';
import { GetDueCardsCountUseCase } from '../usecases/leitnerUseCases.js';
import {
  GetHomeStagesUseCase,
  GetStageDetailUseCase,
} from '../usecases/stageUseCases.js';
import {
  CheckSubscriptionStatusUseCase,
  GetCurrentAccessTierUseCase,
} from '../usecases/subscriptionUseCases.js';

function createSampleStage(orderIndex = 1): Stage {
  return {
    id: `stage-${orderIndex}`,
    orderIndex,
    seasonNumber: 1,
    seasonTitleFa: 'فصل اول',
    phaseNumber: 1,
    phaseTitleFa: 'فاز ۱',
    title: `Stage ${orderIndex}`,
    titleFa: `مرحله ${orderIndex}`,
    briefing: 'Briefing',
    briefingFa: 'توضیحات',
    targetObjective: 'Goal',
    targetObjectiveFa: 'هدف',
    characterBehavior: null,
    backgroundUrl: 'https://cdn.example.com/bg.jpg',
    characterName: 'Emma',
    characterAvatarUrl: null,
    characterGender: 'Woman',
    voiceId: null,
    initialSpeaker: 'Model',
    maxTurns: 12,
    lockStatus: orderIndex === 1 ? 'UNLOCKED' : 'LOCKED_REGISTRATION',
    userProgress: null,
  };
}

function createMockAuthRepository(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    getToken: vi.fn(async () => null),
    saveToken: vi.fn(async () => {}),
    clearSession: vi.fn(async () => {}),
    isLoggedIn: vi.fn(async () => false),
    getCurrentUser: vi.fn(async () => null),
    saveUser: vi.fn(async () => {}),
    fetchCurrentUserRemote: vi.fn(async () =>
      errResult(createAppError('UNAUTHORIZED', 'Unauthorized', 401)),
    ),
    sendOtp: vi.fn(async () => okResult(60)),
    verifyOtp: vi.fn(async () =>
      errResult(createAppError('BAD_REQUEST', 'Invalid OTP', 400)),
    ),
    logout: vi.fn(async () => okResult(undefined)),
    hasSeenIntroVideo: vi.fn(() => false),
    setHasSeenIntroVideo: vi.fn(() => {}),
    getPendingOtpPhone: vi.fn(() => null),
    setPendingOtpPhone: vi.fn(() => {}),
    ...overrides,
  };
}

function createMockSubscriptionRepository(
  overrides: Partial<SubscriptionRepository> = {},
): SubscriptionRepository {
  return {
    getSubscriptionStatus: vi.fn(async () =>
      okResult({ isSubscriber: false, planType: null, expiresAt: null, remainingDays: 0 }),
    ),
    getSubscriptionPlans: vi.fn(async () => okResult([])),
    validatePromoCode: vi.fn(async () =>
      errResult(createAppError('BAD_REQUEST', 'invalid promo', 400)),
    ),
    createDirectCheckout: vi.fn(async () =>
      errResult(createAppError('UNKNOWN', 'not implemented in test')),
    ),
    verifyMarketPurchase: vi.fn(async () =>
      errResult(createAppError('UNKNOWN', 'not implemented in test')),
    ),
    ...overrides,
  };
}

describe('Home UseCases', () => {
  it('returns GUEST without calling subscription endpoint when token is missing', async () => {
    const authRepo = createMockAuthRepository({
      getToken: vi.fn(async () => null),
    });
    const subRepo = createMockSubscriptionRepository({
      getSubscriptionStatus: vi.fn(async () =>
        okResult({ isSubscriber: true, planType: 'MONTHLY', expiresAt: null, remainingDays: 30 }),
      ),
    });

    const useCase = new GetCurrentAccessTierUseCase(authRepo, subRepo);
    const tier = await useCase.execute();

    expect(tier).toBe('GUEST');
    expect(subRepo.getSubscriptionStatus).not.toHaveBeenCalled();
  });

  it('returns SUBSCRIBER when token exists and subscription is active', async () => {
    const authRepo = createMockAuthRepository({
      getToken: vi.fn(async () => 'valid-jwt'),
    });
    const subRepo = createMockSubscriptionRepository({
      getSubscriptionStatus: vi.fn(async () =>
        okResult({ isSubscriber: true, planType: 'YEARLY', expiresAt: '2027-01-01', remainingDays: 365 }),
      ),
    });

    const useCase = new GetCurrentAccessTierUseCase(authRepo, subRepo);
    const tier = await useCase.execute();

    expect(tier).toBe('SUBSCRIBER');
  });

  it('clears session and falls back to GUEST when subscription status returns 401', async () => {
    const authRepo = createMockAuthRepository({
      getToken: vi.fn(async () => 'expired-jwt'),
    });
    const subRepo = createMockSubscriptionRepository({
      getSubscriptionStatus: vi.fn(async () =>
        errResult(createAppError('UNAUTHORIZED', 'Expired token', 401)),
      ),
    });

    const useCase = new GetCurrentAccessTierUseCase(authRepo, subRepo);
    const tier = await useCase.execute();

    expect(tier).toBe('GUEST');
    expect(authRepo.clearSession).toHaveBeenCalledTimes(1);
  });

  it('returns REGISTERED_FREE when token exists and user has no active subscription', async () => {
    const authRepo = createMockAuthRepository({
      getToken: vi.fn(async () => 'valid-jwt'),
    });
    const subRepo = createMockSubscriptionRepository({
      getSubscriptionStatus: vi.fn(async () =>
        okResult({ isSubscriber: false, planType: null, expiresAt: null, remainingDays: 0 }),
      ),
    });

    const useCase = new GetCurrentAccessTierUseCase(authRepo, subRepo);
    const tier = await useCase.execute();

    expect(tier).toBe('REGISTERED_FREE');
  });

  it('fetches Home lookahead window with default lookahead=2 and stage detail', async () => {
    const sampleWindow: HomeStagesWindow = {
      currentTier: 'GUEST',
      totalStages: 15,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [createSampleStage(1), createSampleStage(2), createSampleStage(3)],
    };
    const stageRepo: StageRepository = {
      getHomeStages: vi.fn(async () => okResult(sampleWindow)),
      getStages: vi.fn(async () => okResult([])),
      getStagesPage: vi.fn(async () =>
        okResult<StageCatalogPage>({
          currentTier: 'GUEST',
          stages: [],
          totalStages: 0,
          completedStagesCount: 0,
          totalStarsEarned: 0,
          activeStageOrderIndex: null,
          page: 1,
          totalPages: 1,
          totalItems: 0,
          hasMore: false,
        }),
      ),
      getStageDetail: vi.fn(async () => okResult(createSampleStage(1))),
      saveLocalGuestProgress: vi.fn(async () => okResult(undefined)),
      getLocalGuestProgress: vi.fn(async () => okResult([])),
      clearLocalGuestProgress: vi.fn(async () => okResult(undefined)),
    };

    const getHomeStages = new GetHomeStagesUseCase(stageRepo);
    const getStageDetail = new GetStageDetailUseCase(stageRepo);

    const homeRes = await getHomeStages.execute('GUEST');
    const detailRes = await getStageDetail.execute('stage-1', 'GUEST');

    expect(stageRepo.getHomeStages).toHaveBeenCalledWith('GUEST', 2);
    expect(homeRes.ok && homeRes.data.stages).toHaveLength(3);
    expect(stageRepo.getStageDetail).toHaveBeenCalledWith('stage-1', 'GUEST');
    expect(detailRes.ok && detailRes.data.id).toBe('stage-1');
  });

  it('checks subscription status, journey leaderboard, and Leitner due cards count', async () => {
    const subRepo = createMockSubscriptionRepository({
      getSubscriptionStatus: vi.fn(async () =>
        okResult({ isSubscriber: true, planType: 'MONTHLY', expiresAt: '2026-12-30', remainingDays: 25 }),
      ),
    });
    const leaderboardRepo: LeaderboardRepository = {
      getJourneyLeaderboard: vi.fn(async () =>
        okResult({
          currentUserRank: {
            rank: 4,
            userId: 'u-1',
            displayName: 'مهدی',
            avatarUrl: null,
            totalStars: 12,
            completedStages: 4,
          },
          items: [],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        }),
      ),
    };
    const leitnerRepo: LeitnerRepository = {
      getDueCardsSummary: vi.fn(async () =>
        okResult({ totalCards: 20, dueCards: 5, boxCounts: { 1: 5 } }),
      ),
      getStats: vi.fn(async () =>
        okResult({ totalCards: 20, dueCards: 5, boxCounts: { 1: 5 } }),
      ),
      getCards: vi.fn(async () => okResult([])),
      addCard: vi.fn(),
      deleteCard: vi.fn(),
      reviewCard: vi.fn(),
      getReminderTime: vi.fn(),
      setReminderTime: vi.fn(),
    };

    const subStatus = await new CheckSubscriptionStatusUseCase(subRepo).execute();
    const leaderboard = await new GetJourneyLeaderboardUseCase(leaderboardRepo).execute();
    const dueCount = await new GetDueCardsCountUseCase(leitnerRepo).execute();

    expect(subStatus.ok && subStatus.data.remainingDays).toBe(25);
    expect(leaderboard.ok && leaderboard.data.currentUserRank?.rank).toBe(4);
    expect(dueCount).toEqual(okResult(5));
  });
});
