import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { AuthStatus, User } from '../models/user.js';
import type { AuthRepository } from '../repositories/authRepository.js';
import { isValidIranianMobile, normalizeDigits } from '../utils/phoneUtils.js';

export class CheckAuthStatusUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(): Promise<AuthStatus> {
    const isLoggedIn = await this.authRepository.isLoggedIn();
    if (!isLoggedIn) {
      return { status: 'unauthenticated' };
    }

    const cachedUser = await this.authRepository.getCurrentUser();
    if (cachedUser !== null) {
      return { status: 'authenticated', user: cachedUser };
    }

    const remoteResult = await this.authRepository.fetchCurrentUserRemote();
    if (remoteResult.ok) {
      return { status: 'authenticated', user: remoteResult.data };
    }

    return { status: 'unauthenticated' };
  }
}

export class SendOtpUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(mobile: string): Promise<DataResult<number>> {
    const normalized = normalizeDigits(mobile.trim());
    if (!isValidIranianMobile(normalized)) {
      return errResult(
        createAppError(
          'BAD_REQUEST',
          'شماره موبایل باید ۱۱ رقمی و معتبر باشه (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)',
          400,
        ),
      );
    }
    return this.authRepository.sendOtp(normalized);
  }
}

export class VerifyOtpUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(mobile: string, otpCode: string): Promise<DataResult<User>> {
    const normalizedMobile = normalizeDigits(mobile.trim());
    const normalizedOtp = normalizeDigits(otpCode.trim());

    if (!isValidIranianMobile(normalizedMobile)) {
      return errResult(
        createAppError('BAD_REQUEST', 'شماره موبایل نامعتبر است.', 400),
      );
    }
    if (normalizedOtp.length < 4) {
      return errResult(
        createAppError('BAD_REQUEST', 'کد تایید رو کامل وارد کن.', 400),
      );
    }
    return this.authRepository.verifyOtp(normalizedMobile, normalizedOtp);
  }
}

export class LogoutUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  async execute(): Promise<DataResult<void>> {
    return this.authRepository.logout();
  }
}

export class HasSeenIntroVideoUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(): boolean {
    return this.authRepository.hasSeenIntroVideo();
  }
}

export class SetHasSeenIntroVideoUseCase {
  constructor(private readonly authRepository: AuthRepository) {}

  execute(seen: boolean): void {
    this.authRepository.setHasSeenIntroVideo(seen);
  }
}
