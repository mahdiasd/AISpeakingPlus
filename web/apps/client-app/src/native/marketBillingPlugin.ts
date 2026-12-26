import { registerPlugin } from '@capacitor/core';

export interface MarketBillingPurchaseOptions {
  readonly sku: string;
  readonly payload?: string;
  readonly dynamicPriceToken?: string;
}

export type MarketBillingPurchaseResult =
  | {
      readonly status: 'success';
      readonly purchaseToken: string;
      readonly orderId?: string | null;
      readonly sku: string;
      readonly developerPayload?: string | null;
      readonly market: string;
    }
  | {
      readonly status: 'cancelled';
      readonly message?: string;
    }
  | {
      readonly status: 'error';
      readonly errorCode?: number;
      readonly message: string;
    };

export interface MarketBillingConsumeOptions {
  readonly purchaseToken: string;
}

export interface MarketBillingConsumeResult {
  readonly consumed: boolean;
  readonly message?: string;
}

export interface ActiveMarketSubscription {
  readonly purchaseToken: string;
  readonly orderId?: string | null;
  readonly sku: string;
  readonly developerPayload?: string | null;
  readonly market: string;
}

export interface MarketBillingPluginContract {
  checkAvailability(): Promise<{ readonly available: boolean; readonly market: string }>;
  getActiveSubscriptions?(): Promise<{
    readonly subscriptions: readonly ActiveMarketSubscription[];
  }>;
  purchase(options: MarketBillingPurchaseOptions): Promise<MarketBillingPurchaseResult>;
  consume(options: MarketBillingConsumeOptions): Promise<MarketBillingConsumeResult>;
}

export const MarketBilling = registerPlugin<MarketBillingPluginContract>('MarketBilling');
