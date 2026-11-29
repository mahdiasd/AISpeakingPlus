import { describe, expect, it, vi } from 'vitest';
import { LeaderboardApi } from '../api/leaderboardApi.js';
import { LeitnerApi } from '../api/leitnerApi.js';
import { StageApi } from '../api/stageApi.js';
import { SubscriptionApi } from '../api/subscriptionApi.js';
import { HttpClient } from '../http/httpClient.js';
import { GuideRepositoryImpl } from '../repositories/guideRepositoryImpl.js';
import { LeaderboardRepositoryImpl } from '../repositories/leaderboardRepositoryImpl.js';
import { LeitnerRepositoryImpl } from '../repositories/leitnerRepositoryImpl.js';
import { StageProgressRepositoryImpl } from '../repositories/stageProgressRepositoryImpl.js';
import { StageRepositoryImpl } from '../repositories/stageRepositoryImpl.js';
import { SubscriptionRepositoryImpl } from '../repositories/subscriptionRepositoryImpl.js';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sampleHomeStagesResponse(overrides: Record<string, unknown> = {}) {
  return {
    data: {
      currentTier: 'GUEST',
      totalStages: 15,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      hasMoreUpcoming: true,
      stages: [
        {
          id: 'stage-1',
          orderIndex: 1,
          title: 'Airport',
          titleFa: 'فرودگاه',
          briefingFa: 'ورود به فرودگاه لندن',
          targetObjectiveFa: 'پاسپورت رو نشون بده',
          backgroundUrl: 'https://cdn.example.com/1.jpg',
          characterName: 'Emma',
          lockStatus: 'UNLOCKED',
          progress: null,
        },
        {
          id: 'stage-2',
          orderIndex: 2,
          title: 'Hotel',
          titleFa: 'هتل',
          briefingFa: 'تحویل اتاق',
          targetObjectiveFa: 'اتاق رو رزرو کن',
          backgroundUrl: 'https://cdn.example.com/2.jpg',
          characterName: 'Oliver',
          lockStatus: 'LOCKED_REGISTRATION',
          progress: null,
        },
      ],
      ...overrides,
    },
  };
}

describe('StageRepositoryImpl', () => {
  it('merges local guest progress into Home stages when tier is GUEST', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 3,
          score: 95,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      expect(String(input)).toContain('/api/v2/stages/home?lookahead=2');
      return jsonResponse(sampleHomeStagesResponse());
    });

    const repo = new StageRepositoryImpl(
      new StageApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const res = await repo.getHomeStages('GUEST', 2);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.stages[0]?.userProgress?.stars).toBe(3);
    expect(res.data.stages[0]?.userProgress?.bestScore).toBe(95);
    expect(res.data.stages[1]?.userProgress).toBeNull();
    expect(res.data.completedStagesCount).toBe(1);
    expect(res.data.totalStarsEarned).toBe(3);
  });

  it('does not merge local guest progress when user is authenticated', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 3,
          score: 95,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse(sampleHomeStagesResponse({ currentTier: 'REGISTERED_FREE' })),
    );

    const repo = new StageRepositoryImpl(
      new StageApi(
        new HttpClient({
          fetchImpl: fetchMock,
          getToken: () => storage.getItem(StorageKeys.TOKEN),
        }),
      ),
      storage,
    );

    const res = await repo.getHomeStages('REGISTERED_FREE', 2);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.stages[0]?.userProgress).toBeNull();
    expect(res.data.currentTier).toBe('REGISTERED_FREE');
  });

  it('clears stale token and retries as guest on 401 Unauthorized', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'expired-jwt');
    storage.setItem(StorageKeys.USER, '{"uid":"1"}');

    let callCount = 0;
    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      callCount += 1;
      const headers = init?.headers as Record<string, string> | undefined;
      if (callCount === 1) {
        expect(headers?.['Authorization']).toBe('Bearer expired-jwt');
        return jsonResponse({ errorMessage: 'Unauthorized' }, 401);
      }
      expect(headers?.['Authorization']).toBeUndefined();
      return jsonResponse(sampleHomeStagesResponse());
    });

    const repo = new StageRepositoryImpl(
      new StageApi(
        new HttpClient({
          fetchImpl: fetchMock,
          getToken: () => storage.getItem(StorageKeys.TOKEN),
        }),
      ),
      storage,
    );

    const res = await repo.getHomeStages('REGISTERED_FREE');

    expect(callCount).toBe(2);
    expect(storage.getItem(StorageKeys.TOKEN)).toBeNull();
    expect(storage.getItem(StorageKeys.USER)).toBeNull();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.currentTier).toBe('GUEST');
    }
  });

  it('fetches single stage detail and merges local guest progress in guest mode', async () => {
    const storage = new MemoryStorageAdapter();
    const repo = new StageRepositoryImpl(
      new StageApi(
        new HttpClient({
          fetchImpl: async () =>
            jsonResponse({
              data: {
                id: 'stage-1',
                orderIndex: 1,
                title: 'Airport',
                titleFa: 'فرودگاه',
                briefing: 'Arrive at Heathrow',
                briefingFa: 'ورود به فرودگاه',
                targetObjective: 'Show passport',
                targetObjectiveFa: 'پاسپورت را نشان بده',
                backgroundUrl: 'https://cdn.example.com/1.jpg',
                characterName: 'Emma',
                lockStatus: 'UNLOCKED',
              },
            }),
        }),
      ),
      storage,
    );

    await repo.saveLocalGuestProgress({
      stageId: 'stage-1',
      stars: 2,
      score: 80,
      completedAt: '2026-11-29T12:00:00Z',
    });

    const detail = await repo.getStageDetail('stage-1', 'GUEST');
    expect(detail.ok).toBe(true);
    if (detail.ok) {
      expect(detail.data.userProgress?.stars).toBe(2);
      expect(detail.data.briefing).toBe('Arrive at Heathrow');
    }
  });
});

describe('StageProgressRepositoryImpl', () => {
  it('syncs local guest progress to /api/v2/progress/sync and clears local storage on success', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 3,
          score: 98,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      expect(String(input)).toContain('/api/v2/progress/sync');
      expect(init?.method).toBe('POST');
      return jsonResponse({
        data: {
          syncedItems: [
            {
              stageId: 'stage-1',
              stars: 3,
              bestScore: 98,
              repeatCount: 1,
              completedAt: '2026-11-29T12:00:00Z',
              updatedAt: '2026-11-29T12:00:05Z',
            },
          ],
        },
      });
    });

    const repo = new StageProgressRepositoryImpl(
      new StageApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const result = await repo.syncGuestProgress();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(1);
      expect(result.data[0]?.stars).toBe(3);
    }
    expect(storage.getItem(StorageKeys.GUEST_PROGRESS)).toBeNull();
  });

  it('skips network request when no local guest progress exists', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const repo = new StageProgressRepositoryImpl(
      new StageApi(new HttpClient({ fetchImpl: fetchMock })),
      new MemoryStorageAdapter(),
    );

    const result = await repo.syncGuestProgress();

    expect(result).toEqual({ ok: true, data: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Subscription, Leaderboard, Leitner, and Guide Repositories', () => {
  it('maps subscription status, journey leaderboard, Leitner stats, and guide state', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/api/v2/subscriptions/status')) {
        return jsonResponse({
          data: {
            isSubscriber: true,
            planType: 'YEARLY',
            expiresAt: '2027-11-29',
            remainingDays: 40,
          },
        });
      }
      if (url.includes('/api/v2/leaderboard/journey')) {
        return jsonResponse({
          data: {
            currentUserRank: {
              rank: 2,
              userId: 'u-1',
              displayName: 'مهدی',
              avatarUrl: null,
              totalStars: 17,
              completedStages: 6,
            },
            items: [],
            page: 1,
            pageSize: 20,
            totalCount: 1,
          },
        });
      }
      return jsonResponse({
        data: {
          totalCards: 25,
          dueCards: 5,
          boxCounts: { '1': 3, '2': 2 },
        },
      });
    });

    const http = new HttpClient({ fetchImpl: fetchMock });
    const subRepo = new SubscriptionRepositoryImpl(new SubscriptionApi(http));
    const leaderboardRepo = new LeaderboardRepositoryImpl(new LeaderboardApi(http));
    const leitnerRepo = new LeitnerRepositoryImpl(new LeitnerApi(http));
    const guideRepo = new GuideRepositoryImpl(new MemoryStorageAdapter());

    const sub = await subRepo.getSubscriptionStatus();
    const leaderboard = await leaderboardRepo.getJourneyLeaderboard();
    const leitner = await leitnerRepo.getDueCardsSummary();

    expect(sub.ok && sub.data.remainingDays).toBe(40);
    expect(leaderboard.ok && leaderboard.data.currentUserRank?.totalStars).toBe(17);
    expect(leitner.ok && leitner.data.dueCards).toBe(5);
    expect(leitner.ok && leitner.data.boxCounts[1]).toBe(3);

    expect(guideRepo.isGuideCompleted('journey_map')).toBe(false);
    guideRepo.markGuideCompleted('journey_map');
    expect(guideRepo.isGuideCompleted('journey_map')).toBe(true);
    guideRepo.resetAllGuides();
    expect(guideRepo.isGuideCompleted('journey_map')).toBe(false);
  });
});
