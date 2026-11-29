import { describe, expect, it, vi } from 'vitest';
import { createAppError } from '../models/error.js';
import { errResult, okResult } from '../models/dataResult.js';
import type { User } from '../models/user.js';
import type { AuthRepository } from '../repositories/authRepository.js';
import type { StageProgressRepository } from '../repositories/stageProgressRepository.js';
import {
  CheckAuthStatusUseCase,
  HasSeenIntroVideoUseCase,
  LogoutUseCase,
  SendOtpUseCase,
  SetHasSeenIntroVideoUseCase,
  VerifyOtpUseCase,
} from '../usecases/authUseCases.js';
import { SyncGuestProgressUseCase } from '../usecases/stageUseCases.js';

function createSampleUser(): User {
  return {
    uid: 'user-1',
    nickName: 'مهدی',
    firstName: 'مهدی',
    lastName: 'رضایی',
    mobile: '09152413498',
    gender: null,
    languageLevel: 'B1',
    score: 120,
    avatar: 'default_avatar',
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
    verifyOtp: vi.fn(async () => okResult(createSampleUser())),
    logout: vi.fn(async () => okResult(undefined)),
    hasSeenIntroVideo: vi.fn(() => false),
    setHasSeenIntroVideo: vi.fn(() => {}),
    getPendingOtpPhone: vi.fn(() => null),
    setPendingOtpPhone: vi.fn(() => {}),
    ...overrides,
  };
}

describe('AuthUseCases', () => {
  it('returns unauthenticated in Guest mode without calling remote endpoint', async () => {
    const repo = createMockAuthRepository({
      isLoggedIn: vi.fn(async () => false),
    });
    const useCase = new CheckAuthStatusUseCase(repo);

    const status = await useCase.execute();

    expect(status).toEqual({ status: 'unauthenticated' });
    expect(repo.getCurrentUser).not.toHaveBeenCalled();
    expect(repo.fetchCurrentUserRemote).not.toHaveBeenCalled();
  });

  it('returns cached authenticated user without calling remote endpoint', async () => {
    const user = createSampleUser();
    const repo = createMockAuthRepository({
      isLoggedIn: vi.fn(async () => true),
      getCurrentUser: vi.fn(async () => user),
    });
    const useCase = new CheckAuthStatusUseCase(repo);

    const status = await useCase.execute();

    expect(status).toEqual({ status: 'authenticated', user });
    expect(repo.fetchCurrentUserRemote).not.toHaveBeenCalled();
  });

  it('fetches remote user when logged in and no cached user exists', async () => {
    const user = createSampleUser();
    const repo = createMockAuthRepository({
      isLoggedIn: vi.fn(async () => true),
      getCurrentUser: vi.fn(async () => null),
      fetchCurrentUserRemote: vi.fn(async () => okResult(user)),
    });
    const useCase = new CheckAuthStatusUseCase(repo);

    const status = await useCase.execute();

    expect(status).toEqual({ status: 'authenticated', user });
    expect(repo.fetchCurrentUserRemote).toHaveBeenCalledTimes(1);
  });

  it('returns unauthenticated when remote user fetch fails', async () => {
    const repo = createMockAuthRepository({
      isLoggedIn: vi.fn(async () => true),
      getCurrentUser: vi.fn(async () => null),
      fetchCurrentUserRemote: vi.fn(async () =>
        errResult(createAppError('UNAUTHORIZED', 'Token expired', 401)),
      ),
    });
    const useCase = new CheckAuthStatusUseCase(repo);

    const status = await useCase.execute();

    expect(status).toEqual({ status: 'unauthenticated' });
  });

  it('reads and updates intro video flag', () => {
    const repo = createMockAuthRepository({
      hasSeenIntroVideo: vi.fn(() => true),
    });
    const hasSeen = new HasSeenIntroVideoUseCase(repo);
    const setSeen = new SetHasSeenIntroVideoUseCase(repo);

    expect(hasSeen.execute()).toBe(true);
    setSeen.execute(true);
    expect(repo.setHasSeenIntroVideo).toHaveBeenCalledWith(true);
  });

  it('normalizes Persian digits and validates mobile before calling sendOtp', async () => {
    const repo = createMockAuthRepository();
    const sendOtp = new SendOtpUseCase(repo);

    const invalid = await sendOtp.execute('12345');
    expect(invalid.ok).toBe(false);
    expect(repo.sendOtp).not.toHaveBeenCalled();

    const valid = await sendOtp.execute('۰۹۱۲۳۴۵۶۷۸۹');
    expect(valid).toEqual(okResult(60));
    expect(repo.sendOtp).toHaveBeenCalledWith('09123456789');
  });

  it('validates OTP length and normalizes Persian digits on verifyOtp', async () => {
    const user = createSampleUser();
    const repo = createMockAuthRepository({
      verifyOtp: vi.fn(async () => okResult(user)),
    });
    const verifyOtp = new VerifyOtpUseCase(repo);

    const shortOtp = await verifyOtp.execute('09152413498', '12');
    expect(shortOtp.ok).toBe(false);
    expect(repo.verifyOtp).not.toHaveBeenCalled();

    const result = await verifyOtp.execute('۰۹۱۵۲۴۱۳۴۹۸', '۸۷۷۹۹');
    expect(result).toEqual(okResult(user));
    expect(repo.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
  });

  it('delegates logout and guest progress sync', async () => {
    const authRepo = createMockAuthRepository();
    const logoutUseCase = new LogoutUseCase(authRepo);
    const logoutResult = await logoutUseCase.execute();
    expect(logoutResult.ok).toBe(true);
    expect(authRepo.logout).toHaveBeenCalledTimes(1);

    const stageRepo: StageProgressRepository = {
      syncGuestProgress: vi.fn(async () => okResult([])),
    };
    const syncUseCase = new SyncGuestProgressUseCase(stageRepo);
    const syncResult = await syncUseCase.execute();
    expect(syncResult).toEqual(okResult([]));
    expect(stageRepo.syncGuestProgress).toHaveBeenCalledTimes(1);
  });
});
