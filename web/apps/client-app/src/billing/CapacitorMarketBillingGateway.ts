import type {
  BillingGateway,
  BillingPurchaseOutcome,
  BillingPurchaseRequest,
  MarketType,
  VerifyMarketPurchaseUseCase,
} from '@aispeaking/domain';
import { MarketBilling, type MarketBillingPluginContract } from '../native/marketBillingPlugin.js';

export class CapacitorMarketBillingGateway implements BillingGateway {
  constructor(
    readonly market: Exclude<MarketType, 'DIRECT_WEB'>,
    private readonly verifyMarketPurchaseUseCase: VerifyMarketPurchaseUseCase,
    private readonly plugin: MarketBillingPluginContract = MarketBilling,
  ) {}

  async purchase(request: BillingPurchaseRequest): Promise<BillingPurchaseOutcome> {
    let nativeResult;
    try {
      nativeResult = await this.plugin.purchase({
        sku: request.plan.id,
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
      sku: nativeResult.sku || request.plan.id,
      purchaseToken: nativeResult.purchaseToken,
      orderId: nativeResult.orderId ?? null,
      developerPayload: nativeResult.developerPayload ?? null,
      promoCode: request.promoCode ?? null,
    });

    if (verifyResult.ok) {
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
