import { describe, expect, it, vi } from 'vitest';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { Stage, StageCatalogPage } from '../models/stage.js';
import type { StageRepository } from '../repositories/stageRepository.js';
import { GetStagesPageUseCase } from '../usecases/stageUseCases.js';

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
    lockStatus: orderIndex === 1 ? 'UNLOCKED' : 'LOCKED_PREVIOUS_STAGE',
    userProgress: null,
  };
}

function createMockStageRepository(
  overrides: Partial<StageRepository> = {},
): StageRepository {
  return {
    getHomeStages: vi.fn(async () =>
      errResult(createAppError('UNKNOWN', 'Not implemented in test')),
    ),
    getStages: vi.fn(async () => okResult([])),
    getStagesPage: vi.fn(async (_tier, page = 1, pageSize = 40) =>
      okResult<StageCatalogPage>({
        currentTier: 'GUEST',
        stages: [createSampleStage(1)],
        totalStages: 80,
        completedStagesCount: 0,
        totalStarsEarned: 0,
        activeStageOrderIndex: 1,
        page,
        totalPages: 2,
        totalItems: 80,
        hasMore: page < 2 && pageSize > 0,
      }),
    ),
    getStageDetail: vi.fn(async () => okResult(createSampleStage(1))),
    saveLocalGuestProgress: vi.fn(async () => okResult(undefined)),
    getLocalGuestProgress: vi.fn(async () => okResult([])),
    clearLocalGuestProgress: vi.fn(async () => okResult(undefined)),
    ...overrides,
  };
}

describe('GetStagesPageUseCase', () => {
  it('forwards default page=1 and pageSize=40 and returns StageCatalogPage', async () => {
    const expectedPage: StageCatalogPage = {
      currentTier: 'GUEST',
      stages: [createSampleStage(1), createSampleStage(2)],
      totalStages: 80,
      completedStagesCount: 1,
      totalStarsEarned: 3,
      activeStageOrderIndex: 2,
      page: 1,
      totalPages: 2,
      totalItems: 80,
      hasMore: true,
    };
    const stageRepo = createMockStageRepository({
      getStagesPage: vi.fn(async () => okResult(expectedPage)),
    });
    const useCase = new GetStagesPageUseCase(stageRepo);

    const result = await useCase.execute('GUEST');

    expect(stageRepo.getStagesPage).toHaveBeenCalledTimes(1);
    expect(stageRepo.getStagesPage).toHaveBeenCalledWith('GUEST', 1, 40);
    expect(result).toEqual(okResult(expectedPage));
  });

  it('forwards explicit tier, page, and pageSize arguments', async () => {
    const page2: StageCatalogPage = {
      currentTier: 'SUBSCRIBER',
      stages: [createSampleStage(41)],
      totalStages: 41,
      completedStagesCount: 40,
      totalStarsEarned: 118,
      activeStageOrderIndex: 41,
      page: 2,
      totalPages: 2,
      totalItems: 41,
      hasMore: false,
    };
    const stageRepo = createMockStageRepository({
      getStagesPage: vi.fn(async () => okResult(page2)),
    });
    const useCase = new GetStagesPageUseCase(stageRepo);

    const result = await useCase.execute('SUBSCRIBER', 2, 40);

    expect(stageRepo.getStagesPage).toHaveBeenCalledWith('SUBSCRIBER', 2, 40);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.currentTier).toBe('SUBSCRIBER');
      expect(result.data.page).toBe(2);
      expect(result.data.totalPages).toBe(2);
      expect(result.data.totalItems).toBe(41);
      expect(result.data.hasMore).toBe(false);
      expect(result.data.activeStageOrderIndex).toBe(41);
    }
  });

  it('propagates repository failure without altering error details', async () => {
    const networkError = createAppError('NETWORK_UNAVAILABLE', 'اتصال برقرار نشد');
    const stageRepo = createMockStageRepository({
      getStagesPage: vi.fn(async () => errResult(networkError)),
    });
    const useCase = new GetStagesPageUseCase(stageRepo);

    const result = await useCase.execute('REGISTERED_FREE', 1, 20);

    expect(stageRepo.getStagesPage).toHaveBeenCalledWith('REGISTERED_FREE', 1, 20);
    expect(result).toEqual(errResult(networkError));
  });
});
