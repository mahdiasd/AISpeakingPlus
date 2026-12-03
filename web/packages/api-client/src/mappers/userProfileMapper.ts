import type {
  DetailedUserProfile,
  SubscriptionSummary,
} from '@aispeaking/domain/models/userProfile';
import type {
  DetailedUserProfileResponseDto,
  SubscriptionSummaryDto,
} from '../dto/userProfileDto.js';

export function mapSubscriptionSummaryDtoToDomain(
  dto?: SubscriptionSummaryDto | null,
): SubscriptionSummary {
  return {
    isSubscriber: dto?.isSubscriber ?? false,
    planType: dto?.planType ?? null,
    planTitleFa: dto?.planTitleFa ?? null,
    startedAt: dto?.startedAt ?? null,
    expiresAt: dto?.expiresAt ?? null,
    remainingDays: dto?.remainingDays ?? 0,
  };
}

export function mapDetailedUserProfileDtoToDomain(
  dto: DetailedUserProfileResponseDto,
): DetailedUserProfile {
  return {
    id: dto.id,
    phoneNumber: dto.phoneNumber,
    nickName: dto.nickName ?? '',
    firstName: dto.firstName ?? null,
    lastName: dto.lastName ?? null,
    avatar: dto.avatar ?? 'default_avatar',
    score: dto.score ?? 0,
    totalStars: dto.totalStars ?? 0,
    completedStagesCount: dto.completedStagesCount ?? 0,
    languageLevel: dto.languageLevel ?? '',
    isGuest: false,
    subscription: mapSubscriptionSummaryDtoToDomain(dto.subscription),
  };
}
