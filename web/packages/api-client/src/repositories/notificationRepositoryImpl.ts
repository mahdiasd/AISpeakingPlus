import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  RegisterPushTokenRequest,
  RegisterPushTokenResult,
} from '@aispeaking/domain/models/notification';
import type { NotificationRepository } from '@aispeaking/domain/repositories/notificationRepository';
import type { NotificationApi } from '../api/notificationApi.js';

export class NotificationRepositoryImpl implements NotificationRepository {
  constructor(private readonly notificationApi: NotificationApi) {}

  async registerPushToken(
    request: RegisterPushTokenRequest,
  ): Promise<DataResult<RegisterPushTokenResult>> {
    const result = await this.notificationApi.registerToken({
      token: request.token,
      platform: request.platform ?? 'web',
      topic: request.topic,
    });

    if (!result.ok) {
      return errResult(result.error);
    }

    return okResult(
      {
        success: result.data.success,
        message: result.data.message,
      },
      result.message,
    );
  }
}
