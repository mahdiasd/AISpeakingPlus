import type {
  BillingGateway,
  BillingPurchaseOutcome,
  BillingPurchaseRequest,
  MarketType,
  VerifyMarketPurchaseUseCase,
} from '@aispeaking/domain';
import { MarketBilling, type MarketBillingPluginContract } from '../native/marketBillingPlugin.js';

export function resolveMarketSku(planId: string): string {
  const normalized = planId.trim().toLowerCase();
  if (
    normalized === 'plan-1m' ||
    normalized === '1_month' ||
    normalized === '30_day' ||
    normalized === 'sub_1m_v2'
  ) {
    return 'sub_1m_v2';
  }
  if (
    normalized === 'plan-3m' ||
    normalized === '3_months' ||
    normalized === '90_day' ||
    normalized === 'sub_3m_v2'
  ) {
    return 'sub_3m_v2';
  }
  if (
    normalized === 'plan-6m' ||
    normalized === '6_months' ||
    normalized === '180_day' ||
    normalized === 'sub_6m_v2'
  ) {
    return 'sub_6m_v2';
  }
  return planId.trim();
}

function resolvePlanInfoFromSku(sku: string, fallbackPlanId: string, fallbackTitle: string): {
  readonly planId: string;
  readonly planTitle: string;
} {
  const normalized = sku.trim().toLowerCase();
  if (normalized === 'sub_1m_v2' || normalized === '30_day' || normalized === 'plan-1m' || normalized === '1_month') {
    return { planId: 'plan-1m', planTitle: 'اشتراک ۱ ماهه' };
  }
  if (normalized === 'sub_3m_v2' || normalized === '90_day' || normalized === 'plan-3m' || normalized === '3_months') {
    return { planId: 'plan-3m', planTitle: 'اشتراک ۳ ماهه ویژه' };
  }
  if (normalized === 'sub_6m_v2' || normalized === '180_day' || normalized === 'plan-6m' || normalized === '6_months') {
    return { planId: 'plan-6m', planTitle: 'اشتراک ۶ ماهه طلایی' };
  }
  return { planId: fallbackPlanId, planTitle: fallbackTitle };
}

export class CapacitorMarketBillingGateway implements BillingGateway {
  constructor(
    readonly market: Exclude<MarketType, 'DIRECT_WEB'>,
    private readonly verifyMarketPurchaseUseCase: VerifyMarketPurchaseUseCase,
    private readonly plugin: MarketBillingPluginContract = MarketBilling,
  ) {}

  async purchase(request: BillingPurchaseRequest): Promise<BillingPurchaseOutcome> {
    const marketSku = resolveMarketSku(request.plan.id);

    // Pre-flight guard for CafeBazaar: if this device's CafeBazaar account already holds
    // an active subscription, verify it before opening the purchase sheet so we either
    // recover the current user's subscription or block a duplicate charge on another account.
    if (this.market === 'CAFE_BAZAAR' && typeof this.plugin.getActiveSubscriptions === 'function') {
      try {
        const activeRes = await this.plugin.getActiveSubscriptions();
        const activeSubs = activeRes?.subscriptions ?? [];
        for (const sub of activeSubs) {
          if (!sub.purchaseToken) continue;
          const resolved = resolvePlanInfoFromSku(sub.sku, request.plan.id, request.plan.titleFa);
          const preflightVerify = await this.verifyMarketPurchaseUseCase.execute({
            market: this.market,
            planId: resolved.planId,
            sku: sub.sku,
            purchaseToken: sub.purchaseToken,
            orderId: sub.orderId ?? null,
            developerPayload: sub.developerPayload ?? null,
            promoCode: sub.developerPayload?.trim() || request.promoCode || null,
          });

          if (preflightVerify.ok) {
            return {
              status: 'verified',
              transactionId: preflightVerify.data.transactionId,
              orderId: sub.orderId ?? null,
              planId: resolved.planId,
              planTitle: resolved.planTitle,
              market: this.market,
            };
          }

          if (preflightVerify.error.kind === 'UNAUTHORIZED') {
            return {
              status: 'unauthorized',
              message: preflightVerify.error.message,
            };
          }

          if (
            preflightVerify.error.httpStatus === 409 ||
            preflightVerify.error.kind === 'CONFLICT'
          ) {
            return {
              status: 'error',
              message:
                preflightVerify.error.message ||
                'این اشتراک کافه‌بازار قبلاً روی حساب کاربری دیگری در اپلیکیشن فعال شده است.',
            };
          }
        }
      } catch {
        // Best-effort preflight check; fall through to native purchase if querying Bazaar fails.
      }
    }

    let nativeResult;
    try {
      nativeResult = await this.plugin.purchase({
        sku: marketSku,
        payload: request.promoCode,
        dynamicPriceToken: request.dynamicDiscountToken ?? undefined,
      });
    } catch (error) {
      return {
        status: 'error',
        message:
          error instanceof Error && error.message
            ? error.message
            : 'خطا در اتصال به درگاه پرداخت مارکت.',
      };
    }

    if (nativeResult.status === 'cancelled') {
      return {
        status: 'cancelled',
        message: nativeResult.message || 'پرداخت توسط شما لغو شد.',
      };
    }

    if (nativeResult.status === 'error') {
      return {
        status: 'error',
        message: nativeResult.message || 'خطا در انجام پرداخت از طریق مارکت.',
      };
    }

    const verifyResult = await this.verifyMarketPurchaseUseCase.execute({
      market: this.market,
      planId: request.plan.id,
      sku: nativeResult.sku || marketSku,
      purchaseToken: nativeResult.purchaseToken,
      orderId: nativeResult.orderId ?? null,
      developerPayload: nativeResult.developerPayload ?? null,
      promoCode: request.promoCode ?? null,
    });

    if (verifyResult.ok) {
      // Only Myket uses consumable inapp products for renewable plans;
      // CafeBazaar uses native subscriptions and must not be consumed.
      if (this.market === 'MYKET') {
        try {
          await this.plugin.consume({ purchaseToken: nativeResult.purchaseToken });
        } catch {
          // Best-effort consume; purchase is already verified and granted on server.
        }
      }
      return {
        status: 'verified',
        transactionId: verifyResult.data.transactionId,
        orderId: nativeResult.orderId ?? null,
        planId: request.plan.id,
        planTitle: request.plan.titleFa,
        market: this.market,
      };
    }

    if (verifyResult.error.kind === 'UNAUTHORIZED') {
      return {
        status: 'unauthorized',
        message: verifyResult.error.message,
      };
    }

    return {
      status: 'error',
      message: verifyResult.error.message || 'تایید خرید در سرور انجام نشد.',
    };
  }
}
