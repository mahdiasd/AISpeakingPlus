import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  DirectCheckoutRequestDto,
  DirectCheckoutResponseDto,
  SubscriptionPlanDto,
  SubscriptionStatusResponseDto,
  ValidatePromoRequestDto,
  ValidatePromoResponseDto,
  VerifyMarketPurchaseRequestDto,
  VerifyMarketPurchaseResponseDto,
} from '../dto/subscriptionDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class SubscriptionApi {
  constructor(private readonly http: HttpClient) {}

  async getSubscriptionStatus(): Promise<DataResult<SubscriptionStatusResponseDto>> {
    return this.http.get<SubscriptionStatusResponseDto>('/api/v2/subscriptions/status');
  }

  async getSubscriptionPlans(): Promise<DataResult<SubscriptionPlanDto[]>> {
    return this.http.get<SubscriptionPlanDto[]>('/api/v2/subscriptions/plans', {
      skipAuth: true,
    });
  }

  async validatePromoCode(
    body: ValidatePromoRequestDto,
  ): Promise<DataResult<ValidatePromoResponseDto>> {
    return this.http.post<ValidatePromoResponseDto, ValidatePromoRequestDto>(
      '/api/v2/subscriptions/validate-promo',
      body,
      { skipAuth: true },
    );
  }

  async createDirectCheckout(
    body: DirectCheckoutRequestDto,
  ): Promise<DataResult<DirectCheckoutResponseDto>> {
    return this.http.post<DirectCheckoutResponseDto, DirectCheckoutRequestDto>(
      '/api/v2/subscriptions/direct-checkout',
      body,
    );
  }

  async verifyMarketPurchase(
    body: VerifyMarketPurchaseRequestDto,
  ): Promise<DataResult<VerifyMarketPurchaseResponseDto>> {
    return this.http.post<VerifyMarketPurchaseResponseDto, VerifyMarketPurchaseRequestDto>(
      '/api/v2/subscriptions/verify-market-purchase',
      body,
    );
  }
}
