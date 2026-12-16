import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { AccessTier } from '../models/stage.js';
import type {
  DirectCheckoutResult,
  SubscriptionPlan,
  SubscriptionStatus,
  ValidatePromoResult,
  VerifyMarketPurchaseInput,
  VerifyMarketPurchaseResult,
} from '../models/subscription.js';
import type { AuthRepository } from '../repositories/authRepository.js';
import type { SubscriptionRepository } from '../repositories/subscriptionRepository.js';

export class GetCurrentAccessTierUseCase {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {}

  async execute(): Promise<AccessTier> {
    const token = await this.authRepository.getToken();
    if (!token || token.trim().length === 0) {
      return 'GUEST';
    }

    const subResult = await this.subscriptionRepository.getSubscriptionStatus();
    if (subResult.ok && subResult.data.isSubscriber) {
      return 'SUBSCRIBER';
    }

    if (!subResult.ok && subResult.error.kind === 'UNAUTHORIZED') {
      await this.authRepository.clearSession();
      return 'GUEST';
    }

    return 'REGISTERED_FREE';
  }
}

export class CheckSubscriptionStatusUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(): Promise<DataResult<SubscriptionStatus>> {
    return this.subscriptionRepository.getSubscriptionStatus();
  }
}

export class GetSubscriptionPlansUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(): Promise<DataResult<SubscriptionPlan[]>> {
    return this.subscriptionRepository.getSubscriptionPlans();
  }
}

export class ValidatePromoCodeUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(
    promoCode: string,
    planId?: string,
    market?: string,
  ): Promise<DataResult<ValidatePromoResult>> {
    const normalized = promoCode.trim();
    if (normalized.length === 0) {
      return errResult(createAppError('BAD_REQUEST', 'لطفاً کد تخفیف را وارد کنید.', 400));
    }
    return this.subscriptionRepository.validatePromoCode(normalized, planId, market);
  }
}

export class CreateDirectCheckoutUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(
    planId: string,
    promoCode?: string,
  ): Promise<DataResult<DirectCheckoutResult>> {
    const normalizedPlan = planId.trim();
    if (normalizedPlan.length === 0) {
      return errResult(createAppError('BAD_REQUEST', 'شناسه پلن انتخابی نامعتبر است.', 400));
    }
    const normalizedPromo = promoCode?.trim();
    return this.subscriptionRepository.createDirectCheckout(
      normalizedPlan,
      normalizedPromo && normalizedPromo.length > 0 ? normalizedPromo : undefined,
    );
  }
}

export class VerifyMarketPurchaseUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(input: VerifyMarketPurchaseInput): Promise<DataResult<VerifyMarketPurchaseResult>> {
    if (input.purchaseToken.trim().length === 0) {
      return errResult(createAppError('BAD_REQUEST', 'توکن خرید نامعتبر است.', 400));
    }
    return this.subscriptionRepository.verifyMarketPurchase(input);
  }
}
