import { describe, expect, it, vi } from 'vitest';
import { UserProfileApi } from '../api/userProfileApi.js';
import type { DetailedUserProfileResponseDto } from '../dto/userProfileDto.js';
import { HttpClient } from '../http/httpClient.js';
import { mapDetailedUserProfileDtoToDomain } from '../mappers/userProfileMapper.js';
import { ThemeRepositoryImpl } from '../repositories/themeRepositoryImpl.js';
import { UserProfileRepositoryImpl } from '../repositories/userProfileRepositoryImpl.js';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sampleProfileDto(overrides: Record<string, unknown> = {}): DetailedUserProfileResponseDto {
  return {
    id: 'u-1',
    phoneNumber: '09152413498',
    nickName: 'Sara',
    firstName: 'Sara',
    lastName: 'Karimi',
    avatar: 'avatar_g3',
    score: 140,
    totalStars: 11,
    completedStagesCount: 5,
    languageLevel: 'B1',
    subscription: {
      isSubscriber: true,
      planType: 'TRIAL',
      planTitleFa: 'TRIAL',
      startedAt: '2026-11-01T00:00:00Z',
      expiresAt: '2026-12-01T00:00:00Z',
      remainingDays: 5,
    },
    ...overrides,
  };
}

function envelope(data: unknown, message = 'ok') {
  return { data, message };
}

describe('UserProfileApi', () => {
  it('GETs /api/v2/user/profile', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse(envelope(sampleProfileDto())));
    const api = new UserProfileApi(new HttpClient({ fetchImpl: fetchMock }));

    const result = await api.getProfile();

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/v2/user/profile');
    expect(result.ok).toBe(true);
  });

  it('PUTs /api/v2/user/profile with the profile update body', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse(envelope(sampleProfileDto({ nickName: 'Reza' }))),
    );
    const api = new UserProfileApi(new HttpClient({ fetchImpl: fetchMock }));

    await api.updateProfile({ nickName: 'Reza', avatar: 'avatar_b3' });

    const call = fetchMock.mock.calls[0];
    expect(String(call?.[0])).toBe('/api/v2/user/profile');
    expect((call?.[1] as RequestInit).method).toBe('PUT');
    expect(JSON.parse(String((call?.[1] as RequestInit).body))).toEqual({
      nickName: 'Reza',
      avatar: 'avatar_b3',
    });
  });
});

describe('mapDetailedUserProfileDtoToDomain', () => {
  it('maps DTO fields with sensible fallbacks', () => {
    const mapped = mapDetailedUserProfileDtoToDomain(sampleProfileDto());

    expect(mapped.id).toBe('u-1');
    expect(mapped.phoneNumber).toBe('09152413498');
    expect(mapped.totalStars).toBe(11);
    expect(mapped.completedStagesCount).toBe(5);
    expect(mapped.languageLevel).toBe('B1');
    expect(mapped.isGuest).toBe(false);
    expect(mapped.subscription.isSubscriber).toBe(true);
    expect(mapped.subscription.remainingDays).toBe(5);
  });

  it('applies defaults when optional fields are missing', () => {
    const mapped = mapDetailedUserProfileDtoToDomain({
      id: 'u-2',
      phoneNumber: '09120000000',
    });

    expect(mapped.nickName).toBe('');
    expect(mapped.avatar).toBe('default_avatar');
    expect(mapped.totalStars).toBe(0);
    expect(mapped.subscription.isSubscriber).toBe(false);
    expect(mapped.subscription.planTitleFa).toBeNull();
  });
});

describe('UserProfileRepositoryImpl.getProfile', () => {
  it('synthesizes a guest profile from local progress without any network call', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(
      StorageKeys.GUEST_PROGRESS,
      JSON.stringify([
        { stageId: 'stage-1', stars: 3, score: 95, completedAt: '2026-11-29T12:00:00Z' },
        { stageId: 'stage-2', stars: 2, score: 80, completedAt: '2026-11-29T13:00:00Z' },
      ]),
    );
    const fetchMock = vi.fn<typeof fetch>();
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const result = await repo.getProfile();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.isGuest).toBe(true);
    expect(result.data.languageLevel).toBe('A1');
    expect(result.data.totalStars).toBe(5);
    expect(result.data.completedStagesCount).toBe(2);
  });

  it('fetches the remote profile when an auth token exists and maps it', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');
    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      const headers = init?.headers as Record<string, string> | undefined;
      expect(headers?.['Authorization']).toBe('Bearer valid-jwt');
      return jsonResponse(envelope(sampleProfileDto()));
    });
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(
        new HttpClient({ fetchImpl: fetchMock, getToken: () => storage.getItem(StorageKeys.TOKEN) }),
      ),
      storage,
    );

    const result = await repo.getProfile();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.isGuest).toBe(false);
    expect(result.data.nickName).toBe('Sara');
    expect(result.data.subscription.remainingDays).toBe(5);
  });

  it('clears the stale session and falls back to guest on 401 Unauthorized', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'expired-jwt');
    storage.setItem(StorageKeys.USER, JSON.stringify({ uid: 'u-1', mobile: '09152413498' }));
    storage.setItem(StorageKeys.PENDING_OTP_PHONE, '09152413498');
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'Unauthorized' }, 401),
    );
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(
        new HttpClient({ fetchImpl: fetchMock, getToken: () => storage.getItem(StorageKeys.TOKEN) }),
      ),
      storage,
    );

    const result = await repo.getProfile();

    expect(storage.getItem(StorageKeys.TOKEN)).toBeNull();
    expect(storage.getItem(StorageKeys.USER)).toBeNull();
    expect(storage.getItem(StorageKeys.PENDING_OTP_PHONE)).toBeNull();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.isGuest).toBe(true);
  });

  it('returns an error (without clearing the token) on non-401 failures', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'Server error' }, 500),
    );
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(
        new HttpClient({ fetchImpl: fetchMock, getToken: () => storage.getItem(StorageKeys.TOKEN) }),
      ),
      storage,
    );

    const result = await repo.getProfile();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('INTERNAL_SERVER');
    }
    expect(storage.getItem(StorageKeys.TOKEN)).toBe('valid-jwt');
  });
});

describe('UserProfileRepositoryImpl.updateProfile', () => {
  it('PUTs the update and syncs the User summary into storage', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'valid-jwt');
    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      expect((init as RequestInit).method).toBe('PUT');
      expect(JSON.parse(String((init as RequestInit).body))).toEqual({ nickName: 'Reza' });
      return jsonResponse(envelope(sampleProfileDto({ nickName: 'Reza' })));
    });
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(
        new HttpClient({ fetchImpl: fetchMock, getToken: () => storage.getItem(StorageKeys.TOKEN) }),
      ),
      storage,
    );

    const result = await repo.updateProfile({ nickName: 'Reza' });

    expect(result.ok).toBe(true);
    const stored = JSON.parse(storage.getItem(StorageKeys.USER) ?? '{}') as Record<string, unknown>;
    expect(stored.uid).toBe('u-1');
    expect(stored.nickName).toBe('Reza');
    expect(stored.mobile).toBe('09152413498');
    expect(stored.avatar).toBe('avatar_g3');
  });

  it('rejects guest updates without any network call', async () => {
    const storage = new MemoryStorageAdapter();
    const fetchMock = vi.fn<typeof fetch>();
    const repo = new UserProfileRepositoryImpl(
      new UserProfileApi(new HttpClient({ fetchImpl: fetchMock })),
      storage,
    );

    const result = await repo.updateProfile({ nickName: 'Reza' });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('UNAUTHORIZED');
    }
  });
});

describe('ThemeRepositoryImpl', () => {
  it('defaults to system and persists selected modes', () => {
    const storage = new MemoryStorageAdapter();
    const repo = new ThemeRepositoryImpl(storage);

    expect(repo.getThemeMode()).toBe('system');

    repo.saveThemeMode('dark');
    expect(storage.getItem(StorageKeys.THEME_MODE)).toBe('dark');
    expect(repo.getThemeMode()).toBe('dark');

    repo.saveThemeMode('light');
    expect(repo.getThemeMode()).toBe('light');
  });

  it('ignores unknown persisted values and falls back to system', () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.THEME_MODE, 'neon');
    const repo = new ThemeRepositoryImpl(storage);

    expect(repo.getThemeMode()).toBe('system');
  });
});
