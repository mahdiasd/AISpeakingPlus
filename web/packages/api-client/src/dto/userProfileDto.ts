export interface SubscriptionSummaryDto {
  readonly isSubscriber?: boolean;
  readonly planType?: string | null;
  readonly planTitleFa?: string | null;
  readonly startedAt?: string | null;
  readonly expiresAt?: string | null;
  readonly remainingDays?: number;
}

export interface DetailedUserProfileResponseDto {
  readonly id: string;
  readonly phoneNumber: string;
  readonly nickName?: string;
  readonly firstName?: string | null;
  readonly lastName?: string | null;
  readonly avatar?: string;
  readonly score?: number;
  readonly totalStars?: number;
  readonly completedStagesCount?: number;
  readonly languageLevel?: string;
  readonly subscription?: SubscriptionSummaryDto;
}

export interface UpdateProfileRequestDto {
  readonly nickName?: string | null;
  readonly avatar?: string | null;
  readonly firstName?: string | null;
  readonly lastName?: string | null;
  readonly languageLevel?: string | null;
}
