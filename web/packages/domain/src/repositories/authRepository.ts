import type { DataResult } from '../models/dataResult.js';
import type { User } from '../models/user.js';

export interface AuthRepository {
  getToken(): Promise<string | null>;
  saveToken(token: string): Promise<void>;
  clearSession(): Promise<void>;
  isLoggedIn(): Promise<boolean>;
  getCurrentUser(): Promise<User | null>;
  saveUser(user: User): Promise<void>;
  fetchCurrentUserRemote(): Promise<DataResult<User>>;
  sendOtp(mobile: string): Promise<DataResult<number>>;
  verifyOtp(mobile: string, otpCode: string): Promise<DataResult<User>>;
  logout(): Promise<DataResult<void>>;
  hasSeenIntroVideo(): boolean;
  setHasSeenIntroVideo(seen: boolean): void;
  getPendingOtpPhone(): string | null;
  setPendingOtpPhone(phone: string | null): void;
}
