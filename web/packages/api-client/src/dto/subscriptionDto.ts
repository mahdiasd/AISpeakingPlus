export interface SubscriptionStatusResponseDto {
  readonly isSubscriber: boolean;
  readonly planType?: string | null;
  readonly expiresAt?: string | null;
  readonly remainingDays?: number;
}
