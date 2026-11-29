import { describe, expect, it, vi } from 'vitest';
import { StageApi } from '../api/stageApi.js';
import type { StageCatalogResponseDto } from '../dto/stageDto.js';
import { HttpClient } from '../http/httpClient.js';
import { mapStageCatalogPageDtoToDomain } from '../mappers/stageMapper.js';
import { StageRepositoryImpl } from '../repositories/stageRepositoryImpl.js';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sampleStageDto(orderIndex: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `stage-${orderIndex}`,
    orderIndex,
    seasonNumber: 1,
    seasonTitleFa: 'فصل اول: روزهای آغازین در لندن',
    phaseNumber: orderIndex <= 2 ? 1 : 2,
    phaseTitleFa: orderIndex <= 2 ? 'فاز ۱: ورود' : 'فاز ۲: شهر',
    title: `Stage ${orderIndex}`,
    titleFa: `مرحله ${orderIndex}`,
    briefingFa: `توضیح مرحله ${orderIndex}`,
    targetObjectiveFa: `هدف مرحله ${orderIndex}`,
    backgroundUrl: `https://cdn.example.com/${orderIndex}.jpg`,
    characterName: 'Emma',
    characterAvatarUrl: null,
    lockStatus: orderIndex === 1 ? 'UNLOCKED' : 'LOCKED_REGISTRATION',
    progress: null,
    ...overrides,
  };
}

function sampleCatalogPayload(
  overrides: Record<string, unknown> = {},
  pagingMeta: { page: number; totalPages: number; totalItems: number } | null = {
    page: 1,
    totalPages: 2,
    totalItems: 80,
  },
) {
  return {
    data: {
      currentTier: 'GUEST',
      totalStages: 80,
      completedStagesCount: 0,
      totalStarsEarned: 0,
      activeStageOrderIndex: 1,
      stages: [sampleStageDto(1), sampleStageDto(2)],
      ...overrides,
    },
    pagingMeta,
    message: 'Stages retrieved successfully',
  };
}

describe('StageApi.getStagesPage & mapStageCatalogPageDtoToDomain', () => {
  it('requests /api/v2/stages with clamped page and pageSize query parameters', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse(sampleCatalogPayload()),
    );
    const api = new StageApi(new HttpClient({ fetchImpl: fetchMock }));

    await api.getStagesPage();
    await api.getStagesPage(2, 40);
    await api.getStagesPage(0, 500);

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/v2/stages?page=1&pageSize=40');
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe('/api/v2/stages?page=2&pageSize=40');
    expect(String(fetchMock.mock.calls[2]?.[0])).toBe('/api/v2/stages?page=1&pageSize=100');
  });

  it('maps StageCatalogResponseDto and PagingMetaDto into sorted StageCatalogPage with fallbacks', () => {
    const dto: StageCatalogResponseDto = {
      currentTier: 'SUBSCRIBER',
      stages: [
        sampleStageDto(3, { progress: { stars: 2, bestScore: 84, completedAt: '2026-11-28T10:00:00Z' } }),
        sampleStageDto(1, { progress: { stars: 3, bestScore: 96, completedAt: '2026-11-27T10:00:00Z' } }),
        sampleStageDto(2, { lockStatus: 'UNLOCKED', progress: null }),
      ],
    };

    const mapped = mapStageCatalogPageDtoToDomain(
      dto,
      { page: 1, totalPages: 3, totalItems: 90 },
      1,
    );

    expect(mapped.currentTier).toBe('SUBSCRIBER');
    expect(mapped.stages.map((s) => s.orderIndex)).toEqual([1, 2, 3]);
    expect(mapped.totalStages).toBe(90);
    expect(mapped.completedStagesCount).toBe(2);
    expect(mapped.totalStarsEarned).toBe(5);
    expect(mapped.activeStageOrderIndex).toBe(2);
    expect(mapped.page).toBe(1);
    expect(mapped.totalPages).toBe(3);
    expect(mapped.totalItems).toBe(90);
    expect(mapped.hasMore).toBe(true);

    const lastPage = mapStageCatalogPageDtoToDomain(dto, null, 3);
    expect(lastPage.page).toBe(3);
    expect(lastPage.totalPages).toBe(1);
    expect(lastPage.hasMore).toBe(false);
  });
});

describe('StageRepositoryImpl.getStagesPage', () => {
  it('merges local guest progress on page 1 and updates completedStagesCount, totalStarsEarned, and activeStageOrderIndex', async () => {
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
      expect(String(input)).toBe('/api/v2/stages?page=1&pageSize=40');
      return jsonResponse(sampleCatalogPayload());
    });

    const repo = new StageRepositoryImpl(
      new StageApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const res = await repo.getStagesPage('GUEST', 1, 40);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.currentTier).toBe('GUEST');
    expect(res.data.stages[0]?.userProgress?.stars).toBe(3);
    expect(res.data.stages[0]?.userProgress?.bestScore).toBe(95);
    expect(res.data.stages[1]?.userProgress).toBeNull();
    expect(res.data.completedStagesCount).toBe(1);
    expect(res.data.totalStarsEarned).toBe(3);
    expect(res.data.activeStageOrderIndex).toBe(2);
    expect(res.data.hasMore).toBe(true);
  });

  it('preserves guest local totals when fetching page 2 where locally completed stage is on page 1', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 2,
          score: 88,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      expect(String(input)).toBe('/api/v2/stages?page=2&pageSize=40');
      return jsonResponse(
        sampleCatalogPayload(
          {
            activeStageOrderIndex: 41,
            stages: [sampleStageDto(41), sampleStageDto(42)],
          },
          { page: 2, totalPages: 2, totalItems: 42 },
        ),
      );
    });

    const repo = new StageRepositoryImpl(
      new StageApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const res = await repo.getStagesPage('GUEST', 2, 40);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.page).toBe(2);
    expect(res.data.hasMore).toBe(false);
    expect(res.data.completedStagesCount).toBe(1);
    expect(res.data.totalStarsEarned).toBe(2);
    expect(res.data.activeStageOrderIndex).toBe(41);
  });

  it('does not merge local guest progress when user is authenticated with a valid token', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 3,
          score: 99,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      const headers = init?.headers as Record<string, string> | undefined;
      expect(headers?.['Authorization']).toBe('Bearer valid-jwt');
      return jsonResponse(
        sampleCatalogPayload(
          {
            currentTier: 'SUBSCRIBER',
            completedStagesCount: 0,
            totalStarsEarned: 0,
          },
          { page: 1, totalPages: 2, totalItems: 80 },
        ),
      );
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

    const res = await repo.getStagesPage('SUBSCRIBER', 1, 40);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.currentTier).toBe('SUBSCRIBER');
    expect(res.data.stages[0]?.userProgress).toBeNull();
    expect(res.data.completedStagesCount).toBe(0);
    expect(res.data.totalStarsEarned).toBe(0);
  });

  it('clears stale token, retries without auth, and merges guest progress on 401 Unauthorized', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'expired-jwt');
    storage.setItem(StorageKeys.USER, '{"uid":"u-1"}');
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        {
          stageId: 'stage-1',
          stars: 3,
          score: 94,
          completedAt: '2026-11-29T12:00:00Z',
        },
      ]),
    );

    let callCount = 0;
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      callCount += 1;
      expect(String(input)).toBe('/api/v2/stages?page=1&pageSize=40');
      const headers = init?.headers as Record<string, string> | undefined;
      if (callCount === 1) {
        expect(headers?.['Authorization']).toBe('Bearer expired-jwt');
        return jsonResponse({ errorMessage: 'Unauthorized' }, 401);
      }
      expect(headers?.['Authorization']).toBeUndefined();
      return jsonResponse(sampleCatalogPayload());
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

    const res = await repo.getStagesPage('REGISTERED_FREE', 1, 40);

    expect(callCount).toBe(2);
    expect(storage.getItem(StorageKeys.TOKEN)).toBeNull();
    expect(storage.getItem(StorageKeys.USER)).toBeNull();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.currentTier).toBe('GUEST');
      expect(res.data.stages[0]?.userProgress?.stars).toBe(3);
      expect(res.data.completedStagesCount).toBe(1);
      expect(res.data.totalStarsEarned).toBe(3);
      expect(res.data.activeStageOrderIndex).toBe(2);
    }
  });

  it('returns error without clearing auth token on non-401 failure', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');

    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'Server error' }, 500),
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

    const res = await repo.getStagesPage('REGISTERED_FREE', 1, 40);

    expect(res.ok).toBe(false);
    expect(storage.getItem(StorageKeys.TOKEN)).toBe('valid-jwt');
    if (!res.ok) {
      expect(res.error.kind).toBe('INTERNAL_SERVER');
    }
  });
});
