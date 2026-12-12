import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  RegisterTokenRequestDto,
  RegisterTokenResponseDto,
} from '../dto/notificationDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class NotificationApi {
  constructor(private readonly client: HttpClient) {}

  registerToken(
    request: RegisterTokenRequestDto,
  ): Promise<DataResult<RegisterTokenResponseDto>> {
    return this.client.post<RegisterTokenResponseDto, RegisterTokenRequestDto>(
      '/api/v1/notifications/register-token',
      request,
    );
  }
}
