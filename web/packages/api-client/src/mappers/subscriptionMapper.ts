import type { SubscriptionStatus } from '@aispeaking/domain/models/subscription';
import type { SubscriptionStatusResponseDto } from '../dto/subscriptionDto.js';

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
