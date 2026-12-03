import { describe, expect, it, vi } from 'vitest';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import {
  NICKNAME_VALIDATION_MESSAGE,
  resolveProfileDisplayName,
  type DetailedUserProfile,
  type ThemeMode,
  type UpdateProfileInput,
} from '../models/userProfile.js';
import type { ThemeRepository } from '../repositories/themeRepository.js';
import type { UserProfileRepository } from '../repositories/userProfileRepository.js';
import {
  GetThemeModeUseCase,
  GetUserProfileUseCase,
  SetThemeModeUseCase,
  UpdateUserProfileUseCase,
} from '../usecases/profileUseCases.js';

function sampleProfile(overrides: Partial<DetailedUserProfile> = {}): DetailedUserProfile {
  return {
    id: 'u-1',
    phoneNumber: '09152413498',
    nickName: 'Ali',
    firstName: 'Ali',
    lastName: 'Rezaei',
    avatar: 'avatar_g1',
    score: 120,
    totalStars: 9,
    completedStagesCount: 4,
    languageLevel: 'A2',
    isGuest: false,
    subscription: {
      isSubscriber: false,
      planType: null,
      planTitleFa: null,
      startedAt: null,
      expiresAt: null,
      remainingDays: 0,
    },
    ...overrides,
  };
}

function createMockUserProfileRepository(
  overrides: Partial<UserProfileRepository> = {},
): UserProfileRepository {
  return {
    getProfile: vi.fn(async () => okResult(sampleProfile())),
    updateProfile: vi.fn(async () => okResult(sampleProfile())),
    getGuestProfile: vi.fn(async () =>
      sampleProfile({ id: 'guest', isGuest: true, nickName: '', languageLevel: 'A1' }),
    ),
    ...overrides,
  };
}

describe('GetUserProfileUseCase', () => {
  it('forwards the repository result unchanged', async () => {
    const profile = sampleProfile({ nickName: 'Sara' });
    const repo = createMockUserProfileRepository({
      getProfile: vi.fn(async () => okResult(profile)),
    });
    const useCase = new GetUserProfileUseCase(repo);

    const result = await useCase.execute();

    expect(repo.getProfile).toHaveBeenCalledTimes(1);
    expect(result).toEqual(okResult(profile));
  });
});

describe('UpdateUserProfileUseCase', () => {
  it('rejects nicknames shorter than 2 characters without hitting the repository', async () => {
    const repo = createMockUserProfileRepository();
    const useCase = new UpdateUserProfileUseCase(repo);

    const result = await useCase.execute({ nickName: 'A' });

    expect(repo.updateProfile).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('BAD_REQUEST');
      expect(result.error.message).toBe(NICKNAME_VALIDATION_MESSAGE);
    }
  });

  it('rejects nicknames longer than 50 characters', async () => {
    const repo = createMockUserProfileRepository();
    const useCase = new UpdateUserProfileUseCase(repo);

    const result = await useCase.execute({ nickName: 'x'.repeat(51) });

    expect(repo.updateProfile).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toBe(NICKNAME_VALIDATION_MESSAGE);
    }
  });

  it('trims a valid nickname and forwards it to the repository', async () => {
    const repo = createMockUserProfileRepository({
      updateProfile: vi.fn(async (input: UpdateProfileInput) =>
        okResult(sampleProfile({ nickName: input.nickName ?? 'Ali' })),
      ),
    });
    const useCase = new UpdateUserProfileUseCase(repo);

    const result = await useCase.execute({ nickName: '  Sara  ' });

    expect(repo.updateProfile).toHaveBeenCalledWith({ nickName: 'Sara' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.nickName).toBe('Sara');
    }
  });

  it('forwards avatar and language level updates untouched', async () => {
    const repo = createMockUserProfileRepository({
      updateProfile: vi.fn(async (input: UpdateProfileInput) =>
        okResult(
          sampleProfile({
            avatar: input.avatar ?? 'avatar_g1',
            languageLevel: input.languageLevel ?? 'A2',
          }),
        ),
      ),
    });
    const useCase = new UpdateUserProfileUseCase(repo);

    await useCase.execute({ avatar: 'avatar_b3' });
    await useCase.execute({ languageLevel: 'B2' });

    expect(repo.updateProfile).toHaveBeenNthCalledWith(1, { avatar: 'avatar_b3' });
    expect(repo.updateProfile).toHaveBeenNthCalledWith(2, { languageLevel: 'B2' });
  });

  it('propagates a repository failure unchanged', async () => {
    const networkError = createAppError('NETWORK_UNAVAILABLE', 'اتصال برقرار نشد');
    const repo = createMockUserProfileRepository({
      updateProfile: vi.fn(async () => errResult(networkError)),
    });
    const useCase = new UpdateUserProfileUseCase(repo);

    const result = await useCase.execute({ avatar: 'avatar_g2' });

    expect(result).toEqual(errResult(networkError));
  });
});

describe('Theme use cases', () => {
  it('GetThemeModeUseCase returns the persisted mode', () => {
    const saved: ThemeMode = 'dark';
    const themeRepository: ThemeRepository = {
      getThemeMode: vi.fn(() => saved),
      saveThemeMode: vi.fn(),
    };

    expect(new GetThemeModeUseCase(themeRepository).execute()).toBe('dark');
  });

  it('SetThemeModeUseCase persists the mode and applies it via the injected callback', () => {
    const saveThemeMode = vi.fn();
    const applyTheme = vi.fn();
    const themeRepository: ThemeRepository = {
      getThemeMode: vi.fn((): ThemeMode => 'system'),
      saveThemeMode,
    };

    new SetThemeModeUseCase(themeRepository, applyTheme).execute('light');

    expect(saveThemeMode).toHaveBeenCalledWith('light');
    expect(applyTheme).toHaveBeenCalledWith('light');
  });

  it('SetThemeModeUseCase works without an apply callback', () => {
    const saveThemeMode = vi.fn();
    const themeRepository: ThemeRepository = { getThemeMode: vi.fn((): ThemeMode => 'system'), saveThemeMode };

    expect(() => new SetThemeModeUseCase(themeRepository).execute('system')).not.toThrow();
    expect(saveThemeMode).toHaveBeenCalledWith('system');
  });
});

describe('resolveProfileDisplayName', () => {
  it('prefers the nickname when present', () => {
    expect(resolveProfileDisplayName(sampleProfile({ nickName: 'Sara' }))).toBe('Sara');
  });

  it('falls back to first + last name, then first name', () => {
    expect(
      resolveProfileDisplayName(sampleProfile({ nickName: '', firstName: 'Ali', lastName: 'Karimi' })),
    ).toBe('Ali Karimi');
    expect(
      resolveProfileDisplayName(sampleProfile({ nickName: '', firstName: 'Ali', lastName: null })),
    ).toBe('Ali');
  });

  it('uses guest/user defaults when no name is available', () => {
    expect(
      resolveProfileDisplayName(sampleProfile({ nickName: '', firstName: null, lastName: null, isGuest: true })),
    ).toBe('زبان‌آموز مهمان');
    expect(
      resolveProfileDisplayName(sampleProfile({ nickName: '', firstName: null, lastName: null, isGuest: false })),
    ).toBe('کاربر');
  });
});
