export interface UserProfileDto {
  readonly id: string;
  readonly phoneNumber: string;
  readonly nickName?: string;
  readonly firstName?: string | null;
  readonly lastName?: string | null;
  readonly avatar?: string;
  readonly score?: number;
  readonly languageLevel?: string;
}

export interface SendOtpRequestDto {
  readonly mobile: string;
}

export interface SendOtpResponseDto {
  readonly expiresInSeconds: number;
}

export interface VerifyOtpRequestDto {
  readonly mobile: string;
  readonly otpCode: string;
}

export interface AuthResponseDto {
  readonly token: string;
  readonly user: UserProfileDto;
}
