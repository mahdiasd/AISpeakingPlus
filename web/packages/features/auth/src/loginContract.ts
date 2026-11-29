import type { User } from '@aispeaking/domain/models/user';

export type LoginStep = 'ENTER_PHONE' | 'ENTER_OTP';

export interface LoginUiState {
  readonly step: LoginStep;
  readonly phoneNumber: string;
  readonly otpCode: string;
  readonly isLoading: boolean;
  readonly phoneError: string | null;
  readonly otpError: string | null;
  readonly generalError: string | null;
  readonly countdownSeconds: number;
  readonly canResendOtp: boolean;
}

export type LoginIntent =
  | { readonly type: 'ON_PHONE_CHANGED'; readonly phone: string }
  | { readonly type: 'ON_OTP_CHANGED'; readonly otp: string }
  | { readonly type: 'SEND_OTP_CLICKED' }
  | { readonly type: 'VERIFY_OTP_CLICKED'; readonly otpOverride?: string }
  | { readonly type: 'RESEND_OTP_CLICKED' }
  | { readonly type: 'CHANGE_PHONE_CLICKED' }
  | { readonly type: 'SKIP_GUEST_CLICKED' }
  | { readonly type: 'DISMISS_ERROR' };

export type LoginEffect =
  | { readonly type: 'LOGIN_SUCCESS'; readonly user: User }
  | { readonly type: 'NAVIGATE_TO_MAIN' };
