import { describe, expect, it, vi } from 'vitest';
import { createAppError, errResult, okResult, type SubscriptionPlan } from '@aispeaking/domain';
import { CapacitorMarketBillingGateway } from '../CapacitorMarketBillingGateway.js';
import type { MarketBillingPluginContract } from '../../native/marketBillingPlugin.js';

const PLAN: SubscriptionPlan = {
  id: 'plan-3m',
  type: '3_MONTHS',
  titleFa: 'اشتراک ۳ ماهه ویژه',
  durationDays: 90,
  priceTomans: 115_000,
  discountPercent: 62,
  originalPriceTomans: 299_000,
  badge: 'محبوب‌ترین',
};

describe('CapacitorMarketBillingGateway', () => {
  it('calls MarketBilling.purchase and verifies purchaseToken on server', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-123',
        orderId: 'ord-456',
        sku: 'plan-3m',
        developerPayload: 'GOLD20',
        market: 'CAFE_BAZAAR',
      })),
    };
    const verifyUseCase = {
      execute: vi.fn(async () =>
        okResult({
          isSubscriber: true,
          planType: '3_MONTHS',
          expiresAt: '2027-03-01T00:00:00Z',
          remainingDays: 90,
          transactionId: 'tx-srv-789',
        }),
      ),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({
      plan: PLAN,
      promoCode: 'GOLD20',
      dynamicDiscountToken: 'dyn-tok',
    });

    expect(plugin.purchase).toHaveBeenCalledWith({
      sku: 'plan-3m',
      payload: 'GOLD20',
      dynamicPriceToken: 'dyn-tok',
    });
    expect(verifyUseCase.execute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-3m',
      sku: 'plan-3m',
      purchaseToken: 'tok-123',
      orderId: 'ord-456',
      developerPayload: 'GOLD20',
      promoCode: 'GOLD20',
    });
    expect(outcome).toEqual({
      status: 'verified',
      transactionId: 'tx-srv-789',
      orderId: 'ord-456',
      planId: 'plan-3m',
      planTitle: 'اشتراک ۳ ماهه ویژه',
      market: 'CAFE_BAZAAR',
    });
  });

  it('returns cancelled without calling server verify when user cancels', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'MYKET' })),
      purchase: vi.fn(async () => ({
        status: 'cancelled' as const,
        message: 'خرید توسط کاربر لغو شد',
      })),
    };
    const verifyUseCase = { execute: vi.fn() };

    const gateway = new CapacitorMarketBillingGateway('MYKET', verifyUseCase as never, plugin);
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(outcome).toEqual({
      status: 'cancelled',
      message: 'خرید توسط کاربر لغو شد',
    });
    expect(verifyUseCase.execute).not.toHaveBeenCalled();
  });

  it('returns error without calling server verify when market is unavailable', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: false, market: 'CAFE_BAZAAR' })),
      purchase: vi.fn(async () => ({
        status: 'error' as const,
        errorCode: -1,
        message: 'اتصال به سرویس پرداخت کافه بازار برقرار نشد.',
      })),
    };
    const verifyUseCase = { execute: vi.fn() };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(outcome).toEqual({
      status: 'error',
      message: 'اتصال به سرویس پرداخت کافه بازار برقرار نشد.',
    });
    expect(verifyUseCase.execute).not.toHaveBeenCalled();
  });

  it('returns error when server verification fails', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'MYKET' })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-bad',
        sku: 'plan-3m',
        market: 'MYKET',
      })),
    };
    const verifyUseCase = {
      execute: vi.fn(async () => errResult(createAppError('BAD_REQUEST', 'رسید نامعتبر است', 400))),
    };

    const gateway = new CapacitorMarketBillingGateway('MYKET', verifyUseCase as never, plugin);
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(outcome).toEqual({
      status: 'error',
      message: 'رسید نامعتبر است',
    });
  });
});
