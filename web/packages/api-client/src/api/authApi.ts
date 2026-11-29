import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  AuthResponseDto,
  SendOtpRequestDto,
  SendOtpResponseDto,
  UserProfileDto,
  VerifyOtpRequestDto,
} from '../dto/authDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class AuthApi {
  constructor(private readonly client: HttpClient) {}

  getMe(): Promise<DataResult<UserProfileDto>> {
    return this.client.get<UserProfileDto>('/api/v2/auth/me');
  }

  sendOtp(body: SendOtpRequestDto): Promise<DataResult<SendOtpResponseDto>> {
    return this.client.post<SendOtpResponseDto, SendOtpRequestDto>(
      '/api/v2/auth/otp/send',
      body,
      { skipAuth: true },
    );
  }

  verifyOtp(body: VerifyOtpRequestDto): Promise<DataResult<AuthResponseDto>> {
    return this.client.post<AuthResponseDto, VerifyOtpRequestDto>(
      '/api/v2/auth/otp/verify',
      body,
      { skipAuth: true },
    );
  }

  logout(): Promise<DataResult<unknown>> {
    return this.client.post<unknown>('/api/v2/auth/logout');
  }
}
