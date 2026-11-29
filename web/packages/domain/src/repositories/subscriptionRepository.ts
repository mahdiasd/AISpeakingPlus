import type { DataResult } from '../models/dataResult.js';
import type { SubscriptionStatus } from '../models/subscription.js';

export interface SubscriptionRepository {
  getSubscriptionStatus(): Promise<DataResult<SubscriptionStatus>>;
}
