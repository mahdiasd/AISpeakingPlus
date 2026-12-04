import type { DataResult } from '../models/dataResult.js';
import type {
  DirectCheckoutResult,
  SubscriptionPlan,
  SubscriptionStatus,
  ValidatePromoResult,
} from '../models/subscription.js';

export interface SubscriptionRepository {
  getSubscriptionStatus(): Promise<DataResult<SubscriptionStatus>>;
  getSubscriptionPlans(): Promise<DataResult<SubscriptionPlan[]>>;
  validatePromoCode(
    promoCode: string,
    planId?: string,
    market?: string,
  ): Promise<DataResult<ValidatePromoResult>>;
  createDirectCheckout(
    planId: string,
    promoCode?: string,
  ): Promise<DataResult<DirectCheckoutResult>>;
}
