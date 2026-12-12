import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type {
  RegisterPushTokenRequest,
  RegisterPushTokenResult,
} from '../models/notification.js';
import type { NotificationRepository } from '../repositories/notificationRepository.js';

export class RegisterPushTokenUseCase {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  execute(
    request: RegisterPushTokenRequest,
  ): Promise<DataResult<RegisterPushTokenResult>> {
    const token = request.token.trim();
    if (!token) {
      return Promise.resolve(
        errResult(
          createAppError('BAD_REQUEST', 'توکن اعلان نمی‌تواند خالی باشد.'),
        ),
      );
    }

    return this.notificationRepository.registerPushToken({
      ...request,
      token,
    });
  }
}
