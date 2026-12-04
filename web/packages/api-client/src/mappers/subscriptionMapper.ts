import type {
  DirectCheckoutResult,
  SubscriptionPlan,
  SubscriptionStatus,
  ValidatePromoResult,
} from '@aispeaking/domain/models/subscription';
import type {
  DirectCheckoutResponseDto,
  SubscriptionPlanDto,
  SubscriptionStatusResponseDto,
  ValidatePromoResponseDto,
} from '../dto/subscriptionDto.js';

export function mapSubscriptionStatusDtoToDomain(
  dto: SubscriptionStatusResponseDto,
): SubscriptionStatus {
  return {
    isSubscriber: dto.isSubscriber,
    planType: dto.planType ?? null,
    expiresAt: dto.expiresAt ?? null,
    remainingDays: dto.remainingDays ?? 0,
  };
}

export function mapSubscriptionPlanDtoToDomain(dto: SubscriptionPlanDto): SubscriptionPlan {
  return {
    id: dto.id,
    type: dto.type,
    titleFa: dto.titleFa,
    durationDays: dto.durationDays,
    priceTomans: dto.priceTomans,
    discountPercent: dto.discountPercent ?? 0,
    originalPriceTomans: dto.originalPriceTomans ?? null,
    badge: dto.badge ?? null,
  };
}

export function mapValidatePromoDtoToDomain(dto: ValidatePromoResponseDto): ValidatePromoResult {
  return {
    promoCode: dto.promoCode,
    discountPercent: dto.discountPercent ?? 0,
    discountType: dto.discountType ?? 'PERCENTAGE',
    discountAmountTomans: dto.discountAmountTomans ?? 0,
    originalPriceTomans: dto.originalPriceTomans ?? null,
    finalPriceTomans: dto.finalPriceTomans ?? null,
    dynamicDiscountToken: dto.dynamicDiscountToken ?? null,
    bonusDays: dto.bonusDays ?? 0,
    userMessage: dto.userMessage ?? null,
    message: dto.message ?? '',
  };
}

export function mapDirectCheckoutDtoToDomain(
  dto: DirectCheckoutResponseDto,
): DirectCheckoutResult {
  return {
    paymentUrl: dto.paymentUrl,
    transactionId: dto.transactionId,
    amountTomans: dto.amountTomans,
  };
}
