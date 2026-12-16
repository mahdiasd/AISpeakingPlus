export interface SubscriptionStatusResponseDto {
  readonly isSubscriber: boolean;
  readonly planType?: string | null;
  readonly expiresAt?: string | null;
  readonly remainingDays?: number;
}

export interface SubscriptionPlanDto {
  readonly id: string;
  readonly type: string;
  readonly titleFa: string;
  readonly durationDays: number;
  readonly priceTomans: number;
  readonly discountPercent?: number;
  readonly originalPriceTomans?: number | null;
  readonly badge?: string | null;
}

export interface ValidatePromoRequestDto {
  readonly promoCode: string;
  readonly planId?: string;
  readonly market?: string;
}

export interface ValidatePromoResponseDto {
  readonly promoCode: string;
  readonly discountPercent?: number;
  readonly discountType?: string;
  readonly discountAmountTomans?: number;
  readonly originalPriceTomans?: number | null;
  readonly finalPriceTomans?: number | null;
  readonly dynamicDiscountToken?: string | null;
  readonly bonusDays?: number;
  readonly userMessage?: string | null;
  readonly message?: string;
}

export interface DirectCheckoutRequestDto {
  readonly planId: string;
  readonly promoCode?: string;
}

export interface DirectCheckoutResponseDto {
  readonly paymentUrl: string;
  readonly transactionId: string;
  readonly amountTomans: number;
}

export interface VerifyMarketPurchaseRequestDto {
  readonly market: string;
  readonly planId: string;
  readonly sku: string;
  readonly purchaseToken: string;
  readonly orderId?: string | null;
  readonly developerPayload?: string | null;
  readonly promoCode?: string | null;
}

export interface VerifyMarketPurchaseResponseDto {
  readonly isSubscriber: boolean;
  readonly planType: string;
  readonly expiresAt: string;
  readonly remainingDays: number;
  readonly transactionId: string;
}
