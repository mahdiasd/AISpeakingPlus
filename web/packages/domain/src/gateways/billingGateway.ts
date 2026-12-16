import type { MarketType, SubscriptionPlan } from '../models/subscription.js';

export interface BillingPurchaseRequest {
  readonly plan: SubscriptionPlan;
  readonly promoCode?: string;
  readonly dynamicDiscountToken?: string | null;
}

export type BillingPurchaseOutcome =
  | {
      readonly status: 'redirect';
      readonly url: string;
    }
  | {
      readonly status: 'verified';
      readonly transactionId: string;
      readonly orderId?: string | null;
      readonly planId: string;
      readonly planTitle: string;
      readonly market: MarketType;
    }
  | {
      readonly status: 'cancelled';
      readonly message?: string;
    }
  | {
      readonly status: 'unauthorized';
      readonly message?: string;
    }
  | {
      readonly status: 'error';
      readonly message: string;
    };

/**
 * Abstraction over payment channels (`DIRECT_WEB` ZarinPal redirect vs.
 * native `CAFE_BAZAAR` / `MYKET` in-app billing + server verification).
 */
export interface BillingGateway {
  readonly market: MarketType;
  purchase(request: BillingPurchaseRequest): Promise<BillingPurchaseOutcome>;
}
