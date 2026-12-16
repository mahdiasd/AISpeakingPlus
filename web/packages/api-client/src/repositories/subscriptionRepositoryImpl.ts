import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  DirectCheckoutResult,
  SubscriptionPlan,
  SubscriptionStatus,
  ValidatePromoResult,
  VerifyMarketPurchaseInput,
  VerifyMarketPurchaseResult,
} from '@aispeaking/domain/models/subscription';
import type { SubscriptionRepository } from '@aispeaking/domain/repositories/subscriptionRepository';
import type { SubscriptionApi } from '../api/subscriptionApi.js';
import {
  mapDirectCheckoutDtoToDomain,
  mapSubscriptionPlanDtoToDomain,
  mapSubscriptionStatusDtoToDomain,
  mapValidatePromoDtoToDomain,
} from '../mappers/subscriptionMapper.js';

export class SubscriptionRepositoryImpl implements SubscriptionRepository {
  constructor(private readonly subscriptionApi: SubscriptionApi) {}

  async getSubscriptionStatus(): Promise<DataResult<SubscriptionStatus>> {
    const result = await this.subscriptionApi.getSubscriptionStatus();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapSubscriptionStatusDtoToDomain(result.data), result.message);
  }

  async getSubscriptionPlans(): Promise<DataResult<SubscriptionPlan[]>> {
    const result = await this.subscriptionApi.getSubscriptionPlans();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data.map(mapSubscriptionPlanDtoToDomain), result.message);
  }

  async validatePromoCode(
    promoCode: string,
    planId?: string,
    market?: string,
  ): Promise<DataResult<ValidatePromoResult>> {
    const result = await this.subscriptionApi.validatePromoCode({ promoCode, planId, market });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapValidatePromoDtoToDomain(result.data), result.message);
  }

  async createDirectCheckout(
    planId: string,
    promoCode?: string,
  ): Promise<DataResult<DirectCheckoutResult>> {
    const result = await this.subscriptionApi.createDirectCheckout({ planId, promoCode });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapDirectCheckoutDtoToDomain(result.data), result.message);
  }

  async verifyMarketPurchase(
    input: VerifyMarketPurchaseInput,
  ): Promise<DataResult<VerifyMarketPurchaseResult>> {
    const result = await this.subscriptionApi.verifyMarketPurchase({
      market: input.market,
      planId: input.planId,
      sku: input.sku,
      purchaseToken: input.purchaseToken,
      orderId: input.orderId ?? null,
      developerPayload: input.developerPayload ?? null,
      promoCode: input.promoCode ?? null,
    });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data, result.message);
  }
}
