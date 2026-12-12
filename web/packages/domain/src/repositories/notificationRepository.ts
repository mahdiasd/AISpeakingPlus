import type { DataResult } from '../models/dataResult.js';
import type {
  RegisterPushTokenRequest,
  RegisterPushTokenResult,
} from '../models/notification.js';

export interface NotificationRepository {
  registerPushToken(
    request: RegisterPushTokenRequest,
  ): Promise<DataResult<RegisterPushTokenResult>>;
}
