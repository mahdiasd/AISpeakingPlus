import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  DetailedUserProfileResponseDto,
  UpdateProfileRequestDto,
} from '../dto/userProfileDto.js';
import type { HttpClient, RequestOptions } from '../http/httpClient.js';

export class UserProfileApi {
  constructor(private readonly http: HttpClient) {}

  getProfile(options?: RequestOptions): Promise<DataResult<DetailedUserProfileResponseDto>> {
    return this.http.get<DetailedUserProfileResponseDto>('/api/v2/user/profile', options);
  }

  updateProfile(
    body: UpdateProfileRequestDto,
    options?: RequestOptions,
  ): Promise<DataResult<DetailedUserProfileResponseDto>> {
    return this.http.put<DetailedUserProfileResponseDto, UpdateProfileRequestDto>(
      '/api/v2/user/profile',
      body,
      options,
    );
  }
}
