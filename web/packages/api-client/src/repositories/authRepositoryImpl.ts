import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { User } from '@aispeaking/domain/models/user';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { AuthApi } from '../api/authApi.js';
import { mapUserProfileDtoToDomain } from '../mappers/userMapper.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

export class AuthRepositoryImpl implements AuthRepository {
  constructor(
    private readonly authApi: AuthApi,
    private readonly storage: StorageAdapter,
  ) {}

  async getToken(): Promise<string | null> {
    const token = this.storage.getItem(StorageKeys.TOKEN);
    if (!token || token.trim().length === 0) return null;
    return token;
  }

  async saveToken(token: string): Promise<void> {
    this.storage.setItem(StorageKeys.TOKEN, token);
  }

  async clearSession(): Promise<void> {
    this.storage.removeItem(StorageKeys.TOKEN);
    this.storage.removeItem(StorageKeys.USER);
    this.storage.removeItem(StorageKeys.PENDING_OTP_PHONE);
  }

  async isLoggedIn(): Promise<boolean> {
    const token = await this.getToken();
    return token !== null;
  }

  async getCurrentUser(): Promise<User | null> {
    const raw = this.storage.getItem(StorageKeys.USER);
    if (!raw || raw.trim().length === 0) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<User>;
      if (typeof parsed.uid !== 'string' || typeof parsed.mobile !== 'string') {
        return null;
      }
      return {
        uid: parsed.uid,
        nickName: parsed.nickName ?? '',
        firstName: parsed.firstName ?? '',
        lastName: parsed.lastName ?? '',
        mobile: parsed.mobile,
        gender: parsed.gender ?? null,
        languageLevel: parsed.languageLevel ?? '',
        score: typeof parsed.score === 'number' ? parsed.score : 0,
        avatar: parsed.avatar ?? '',
      };
    } catch {
      return null;
    }
  }

  async saveUser(user: User): Promise<void> {
    this.storage.setItem(StorageKeys.USER, JSON.stringify(user));
  }

  async fetchCurrentUserRemote(): Promise<DataResult<User>> {
    const result = await this.authApi.getMe();
    if (!result.ok) {
      if (result.error.kind === 'UNAUTHORIZED') {
        await this.clearSession();
      }
      return errResult(result.error);
    }

    const user = mapUserProfileDtoToDomain(result.data);
    await this.saveUser(user);
    return okResult(user, result.message);
  }

  async sendOtp(mobile: string): Promise<DataResult<number>> {
    const result = await this.authApi.sendOtp({ mobile });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data.expiresInSeconds, result.message);
  }

  async verifyOtp(mobile: string, otpCode: string): Promise<DataResult<User>> {
    const result = await this.authApi.verifyOtp({ mobile, otpCode });
    if (!result.ok) {
      return errResult(result.error);
    }

    await this.saveToken(result.data.token);
    const user = mapUserProfileDtoToDomain(result.data.user);
    await this.saveUser(user);
    this.setPendingOtpPhone(null);
    return okResult(user, result.message);
  }

  async logout(): Promise<DataResult<void>> {
    try {
      await this.authApi.logout();
    } catch {
      // Best-effort remote token invalidation
    }
    await this.clearSession();
    return okResult(undefined);
  }

  hasSeenIntroVideo(): boolean {
    return this.storage.getItem(StorageKeys.HAS_SEEN_INTRO_VIDEO) === 'true';
  }

  setHasSeenIntroVideo(seen: boolean): void {
    this.storage.setItem(StorageKeys.HAS_SEEN_INTRO_VIDEO, seen ? 'true' : 'false');
  }

  getPendingOtpPhone(): string | null {
    const phone = this.storage.getItem(StorageKeys.PENDING_OTP_PHONE);
    if (!phone || phone.trim().length === 0) return null;
    return phone;
  }

  setPendingOtpPhone(phone: string | null): void {
    if (phone === null || phone.trim().length === 0) {
      this.storage.removeItem(StorageKeys.PENDING_OTP_PHONE);
    } else {
      this.storage.setItem(StorageKeys.PENDING_OTP_PHONE, phone.trim());
    }
  }
}
