import { describe, expect, it, vi } from 'vitest';
import { AnnouncementApi } from '../api/announcementApi.js';
import { AuthApi } from '../api/authApi.js';
import { ConfigApi } from '../api/configApi.js';
import { HttpClient } from '../http/httpClient.js';
import { AnnouncementRepositoryImpl } from '../repositories/announcementRepositoryImpl.js';
import { AuthRepositoryImpl } from '../repositories/authRepositoryImpl.js';
import { ConfigRepositoryImpl } from '../repositories/configRepositoryImpl.js';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('ConfigRepositoryImpl', () => {
  it('maps snake_case UpdateResponseDto fields to camelCase AppConfig', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          update: {
            force_version: 10,
            last_version: 15,
            suggest_version: 14,
            link: 'https://cafebazaar.ir/app/ir.aispeaking',
            message: 'بروزرسانی جدید',
          },
          welcomeMessage: null,
          tokenAlive: true,
        },
        message: 'تنظیمات با موفقیت دریافت شد',
      }),
    );
    const repo = new ConfigRepositoryImpl(new ConfigApi(new HttpClient({ fetchImpl: fetchMock })));

    const result = await repo.fetchConfig({ appVersion: '1.0.0', versionCode: 10 });

    expect(result).toEqual({
      ok: true,
      message: 'تنظیمات با موفقیت دریافت شد',
      data: {
        update: {
          forceVersion: 10,
          lastVersion: 15,
          suggestVersion: 14,
          link: 'https://cafebazaar.ir/app/ir.aispeaking',
          message: 'بروزرسانی جدید',
        },
        welcomeMessage: null,
        tokenAlive: true,
        isNonIranIp: false,
      },
    });
  });

  it('maps isNonIranIp when true in ConfigResponseDto', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          update: {
            force_version: 10,
            last_version: 10,
            suggest_version: 10,
            link: 'https://cafebazaar.ir/app/ir.aispeaking',
            message: 'بروزرسانی',
          },
          welcomeMessage: null,
          tokenAlive: true,
          isNonIranIp: true,
        },
        message: 'ok',
      }),
    );
    const repo = new ConfigRepositoryImpl(new ConfigApi(new HttpClient({ fetchImpl: fetchMock })));
    const result = await repo.fetchConfig();
    expect(result.ok && result.data.isNonIranIp).toBe(true);
  });
});

describe('AnnouncementRepositoryImpl', () => {
  it('returns mapped announcement when active and null when server returns data: null or errors', async () => {
    const fetchOk = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          id: 'ann-42',
          title: 'تخفیف ویژه',
          message: 'اشتراک سالانه با تخفیف',
          type: 'success',
          isBlocking: false,
          isActive: true,
          primaryButtonText: '',
          primaryButtonAction: 'NAVIGATE',
          primaryButtonValue: 'subscription',
          createdAt: '2026-11-27T10:00:00Z',
          updatedAt: '2026-11-27T10:00:00Z',
        },
      }),
    );
    const storage = new MemoryStorageAdapter();
    const repo = new AnnouncementRepositoryImpl(
      new AnnouncementApi(new HttpClient({ fetchImpl: fetchOk })),
      storage,
    );

    const ann = await repo.getActiveAnnouncement();
    expect(ann).toEqual({
      id: 'ann-42',
      title: 'تخفیف ویژه',
      message: 'اشتراک سالانه با تخفیف',
      type: 'SUCCESS',
      imageUrl: null,
      isBlocking: false,
      isActive: true,
      primaryButtonText: 'فهمیدم',
      primaryButtonAction: 'NAVIGATE',
      primaryButtonValue: 'subscription',
      secondaryButtonText: null,
      secondaryButtonAction: null,
      secondaryButtonValue: null,
      createdAt: '2026-11-27T10:00:00Z',
      updatedAt: '2026-11-27T10:00:00Z',
    });

    const nullRepo = new AnnouncementRepositoryImpl(
      new AnnouncementApi(
        new HttpClient({
          fetchImpl: vi.fn(async () => jsonResponse({ data: null })),
        }),
      ),
      storage,
    );
    expect(await nullRepo.getActiveAnnouncement()).toBeNull();

    const errRepo = new AnnouncementRepositoryImpl(
      new AnnouncementApi(
        new HttpClient({
          fetchImpl: vi.fn(async () => {
            throw new TypeError('offline');
          }),
        }),
      ),
      storage,
    );
    expect(await errRepo.getActiveAnnouncement()).toBeNull();
  });

  it('suppresses announcement for 24 hours and expires after 24 hours', () => {
    let currentTime = 1_700_000_000_000;
    const storage = new MemoryStorageAdapter();
    const repo = new AnnouncementRepositoryImpl(
      new AnnouncementApi(new HttpClient({ fetchImpl: vi.fn() })),
      storage,
      () => currentTime,
    );

    expect(repo.isAnnouncementSuppressed('ann-1')).toBe(false);
    repo.suppressAnnouncement('ann-1', 24);
    expect(repo.isAnnouncementSuppressed('ann-1')).toBe(true);

    // 23 hours later -> still suppressed
    currentTime += 23 * 60 * 60 * 1000;
    expect(repo.isAnnouncementSuppressed('ann-1')).toBe(true);

    // 1 more hour -> expired
    currentTime += 1 * 60 * 60 * 1000;
    expect(repo.isAnnouncementSuppressed('ann-1')).toBe(false);
  });
});

describe('AuthRepositoryImpl', () => {
  it('persists token, user, intro flag and handles corrupt user JSON safely', async () => {
    const storage = new MemoryStorageAdapter();
    const repo = new AuthRepositoryImpl(
      new AuthApi(new HttpClient({ fetchImpl: vi.fn() })),
      storage,
    );

    expect(await repo.isLoggedIn()).toBe(false);
    expect(repo.hasSeenIntroVideo()).toBe(false);

    await repo.saveToken('tok-abc');
    expect(await repo.isLoggedIn()).toBe(true);
    expect(await repo.getToken()).toBe('tok-abc');

    storage.setItem(StorageKeys.USER, '{bad-json');
    expect(await repo.getCurrentUser()).toBeNull();

    repo.setHasSeenIntroVideo(true);
    expect(repo.hasSeenIntroVideo()).toBe(true);
  });

  it('clears session when fetchCurrentUserRemote receives 401', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'stale-token');
    storage.setItem(StorageKeys.USER, JSON.stringify({ uid: '1', mobile: '09152413498' }));

    const repo = new AuthRepositoryImpl(
      new AuthApi(
        new HttpClient({
          getToken: () => storage.getItem(StorageKeys.TOKEN),
          fetchImpl: vi.fn(async () => jsonResponse({ errorCode: 401, errorMessage: 'Expired' }, 401)),
        }),
      ),
      storage,
    );

    const result = await repo.fetchCurrentUserRemote();
    expect(result.ok).toBe(false);
    expect(await repo.getToken()).toBeNull();
    expect(await repo.getCurrentUser()).toBeNull();
  });
});
