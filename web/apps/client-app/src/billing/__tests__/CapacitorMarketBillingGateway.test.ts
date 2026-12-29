import { describe, expect, it, vi } from 'vitest';
import { createAppError, errResult, okResult, type SubscriptionPlan } from '@aispeaking/domain';
import {
  CapacitorMarketBillingGateway,
  resolveMarketSku,
} from '../CapacitorMarketBillingGateway.js';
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
  it('maps plan ids to canonical v2 CafeBazaar/Myket SKUs', () => {
    expect(resolveMarketSku('plan-1m')).toBe('sub_1m_v2');
    expect(resolveMarketSku('1_MONTH')).toBe('sub_1m_v2');
    expect(resolveMarketSku('30_day')).toBe('sub_1m_v2');
    expect(resolveMarketSku('sub_1m_v2')).toBe('sub_1m_v2');
    expect(resolveMarketSku('plan-3m')).toBe('sub_3m_v2');
    expect(resolveMarketSku('3_MONTHS')).toBe('sub_3m_v2');
    expect(resolveMarketSku('90_day')).toBe('sub_3m_v2');
    expect(resolveMarketSku('sub_3m_v2')).toBe('sub_3m_v2');
    expect(resolveMarketSku('plan-6m')).toBe('sub_6m_v2');
    expect(resolveMarketSku('6_MONTHS')).toBe('sub_6m_v2');
    expect(resolveMarketSku('180_day')).toBe('sub_6m_v2');
    expect(resolveMarketSku('sub_6m_v2')).toBe('sub_6m_v2');
    expect(resolveMarketSku('custom-sku')).toBe('custom-sku');
  });

  it('calls MarketBilling.purchase with v2 SKU for CafeBazaar subscription, verifies on server, and does not consume', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-123',
        orderId: 'ord-456',
        sku: 'sub_3m_v2',
        developerPayload: 'GOLD20',
        market: 'CAFE_BAZAAR',
      })),
      consume: vi.fn(async () => ({ consumed: true })),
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
      sku: 'sub_3m_v2',
      payload: 'GOLD20',
      dynamicPriceToken: 'dyn-tok',
    });
    expect(verifyUseCase.execute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-3m',
      sku: 'sub_3m_v2',
      purchaseToken: 'tok-123',
      orderId: 'ord-456',
      developerPayload: 'GOLD20',
      promoCode: 'GOLD20',
    });
    expect(plugin.consume).not.toHaveBeenCalled();
    expect(outcome).toEqual({
      status: 'verified',
      transactionId: 'tx-srv-789',
      orderId: 'ord-456',
      planId: 'plan-3m',
      planTitle: 'اشتراک ۳ ماهه ویژه',
      market: 'CAFE_BAZAAR',
    });
  });

  it('consumes Myket purchase after verification and still returns verified if consume throws', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'MYKET' })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-123',
        orderId: 'ord-456',
        sku: 'sub_3m_v2',
        market: 'MYKET',
      })),
      consume: vi.fn(async () => {
        throw new Error('consume failed');
      }),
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

    const gateway = new CapacitorMarketBillingGateway('MYKET', verifyUseCase as never, plugin);
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(plugin.consume).toHaveBeenCalledWith({ purchaseToken: 'tok-123' });
    expect(outcome).toEqual({
      status: 'verified',
      transactionId: 'tx-srv-789',
      orderId: 'ord-456',
      planId: 'plan-3m',
      planTitle: 'اشتراک ۳ ماهه ویژه',
      market: 'MYKET',
    });
  });

  it('returns cancelled without calling server verify or consume when user cancels', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'MYKET' })),
      purchase: vi.fn(async () => ({
        status: 'cancelled' as const,
        message: 'خرید توسط کاربر لغو شد',
      })),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const verifyUseCase = { execute: vi.fn() };

    const gateway = new CapacitorMarketBillingGateway('MYKET', verifyUseCase as never, plugin);
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(outcome).toEqual({
      status: 'cancelled',
      message: 'خرید توسط کاربر لغو شد',
    });
    expect(verifyUseCase.execute).not.toHaveBeenCalled();
    expect(plugin.consume).not.toHaveBeenCalled();
  });

  it('returns error without calling server verify or consume when market is unavailable', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: false, market: 'CAFE_BAZAAR' })),
      purchase: vi.fn(async () => ({
        status: 'error' as const,
        errorCode: -1,
        message: 'اتصال به سرویس پرداخت کافه بازار برقرار نشد.',
      })),
      consume: vi.fn(async () => ({ consumed: true })),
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
    expect(plugin.consume).not.toHaveBeenCalled();
  });

  it('returns error and does not consume when server verification fails', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'MYKET' })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-bad',
        sku: 'sub_3m_v2',
        market: 'MYKET',
      })),
      consume: vi.fn(async () => ({ consumed: true })),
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
    expect(plugin.consume).not.toHaveBeenCalled();
  });

  it('blocks CafeBazaar purchase sheet when device holds an active subscription belonging to another account (409)', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      getActiveSubscriptions: vi.fn(async () => ({
        subscriptions: [
          {
            purchaseToken: 'tok-other-user',
            orderId: 'ord-other',
            sku: 'sub_1m_v2',
            market: 'CAFE_BAZAAR',
          },
        ],
      })),
      purchase: vi.fn(),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const conflictMessage =
      'این اشتراک کافه‌بازار قبلاً روی حساب کاربری دیگری در اپلیکیشن فعال شده است.';
    const verifyUseCase = {
      execute: vi.fn(async () => errResult(createAppError('CONFLICT', conflictMessage, 409))),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(plugin.purchase).not.toHaveBeenCalled();
    expect(outcome).toEqual({
      status: 'error',
      message: conflictMessage,
    });
  });

  it('recovers CafeBazaar active subscription during preflight without opening purchase sheet', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      getActiveSubscriptions: vi.fn(async () => ({
        subscriptions: [
          {
            purchaseToken: 'tok-own-user',
            orderId: 'ord-own',
            sku: 'sub_1m_v2',
            market: 'CAFE_BAZAAR',
          },
        ],
      })),
      purchase: vi.fn(),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const verifyUseCase = {
      execute: vi.fn(async () =>
        okResult({
          isSubscriber: true,
          planType: '1_MONTH',
          expiresAt: '2027-02-24T06:22:00Z',
          remainingDays: 60,
          transactionId: 'tx-recovered',
        }),
      ),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(plugin.purchase).not.toHaveBeenCalled();
    expect(outcome).toEqual({
      status: 'verified',
      transactionId: 'tx-recovered',
      orderId: 'ord-own',
      planId: 'plan-1m',
      planTitle: 'اشتراک ۱ ماهه',
      market: 'CAFE_BAZAAR',
    });
  });

  it('falls through to native CafeBazaar purchase if preflight token is expired (400)', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      getActiveSubscriptions: vi.fn(async () => ({
        subscriptions: [
          {
            purchaseToken: 'tok-expired',
            orderId: 'ord-old',
            sku: 'sub_1m_v2',
            market: 'CAFE_BAZAAR',
          },
        ],
      })),
      purchase: vi.fn(async () => ({
        status: 'success' as const,
        purchaseToken: 'tok-fresh',
        orderId: 'ord-fresh',
        sku: 'sub_3m_v2',
        market: 'CAFE_BAZAAR',
      })),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const verifyUseCase = {
      execute: vi
        .fn()
        .mockResolvedValueOnce(errResult(createAppError('BAD_REQUEST', 'expired', 400)))
        .mockResolvedValueOnce(
          okResult({
            isSubscriber: true,
            planType: '3_MONTHS',
            expiresAt: '2027-03-26T00:00:00Z',
            remainingDays: 90,
            transactionId: 'tx-fresh',
          }),
        ),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN });

    expect(plugin.purchase).toHaveBeenCalledTimes(1);
    expect(outcome).toEqual({
      status: 'verified',
      transactionId: 'tx-fresh',
      orderId: 'ord-fresh',
      planId: 'plan-3m',
      planTitle: 'اشتراک ۳ ماهه ویژه',
      market: 'CAFE_BAZAAR',
    });
  });

  it('sends promoCode from sub.developerPayload during preflightVerify when present', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      getActiveSubscriptions: vi.fn(async () => ({
        subscriptions: [
          {
            purchaseToken: 'tok-promo-payload',
            orderId: 'ord-promo',
            sku: 'sub_1m_v2',
            developerPayload: 'DEY_98',
            market: 'CAFE_BAZAAR',
          },
        ],
      })),
      purchase: vi.fn(),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const verifyUseCase = {
      execute: vi.fn(async () =>
        okResult({
          isSubscriber: true,
          planType: '1_MONTH',
          expiresAt: '2027-02-24T06:22:00Z',
          remainingDays: 30,
          transactionId: 'tx-promo-payload',
        }),
      ),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN, promoCode: 'FALLBACK10' });

    expect(verifyUseCase.execute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-1m',
      sku: 'sub_1m_v2',
      purchaseToken: 'tok-promo-payload',
      orderId: 'ord-promo',
      developerPayload: 'DEY_98',
      promoCode: 'DEY_98',
    });
    expect(outcome.status).toBe('verified');
  });

  it('falls back to request.promoCode during preflightVerify when sub.developerPayload is absent or blank', async () => {
    const plugin: MarketBillingPluginContract = {
      checkAvailability: vi.fn(async () => ({ available: true, market: 'CAFE_BAZAAR' })),
      getActiveSubscriptions: vi.fn(async () => ({
        subscriptions: [
          {
            purchaseToken: 'tok-blank-payload',
            orderId: 'ord-blank',
            sku: 'sub_1m_v2',
            developerPayload: '   ',
            market: 'CAFE_BAZAAR',
          },
        ],
      })),
      purchase: vi.fn(),
      consume: vi.fn(async () => ({ consumed: true })),
    };
    const verifyUseCase = {
      execute: vi.fn(async () =>
        okResult({
          isSubscriber: true,
          planType: '1_MONTH',
          expiresAt: '2027-02-24T06:22:00Z',
          remainingDays: 30,
          transactionId: 'tx-blank-payload',
        }),
      ),
    };

    const gateway = new CapacitorMarketBillingGateway(
      'CAFE_BAZAAR',
      verifyUseCase as never,
      plugin,
    );
    const outcome = await gateway.purchase({ plan: PLAN, promoCode: 'GOLD20' });

    expect(verifyUseCase.execute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-1m',
      sku: 'sub_1m_v2',
      purchaseToken: 'tok-blank-payload',
      orderId: 'ord-blank',
      developerPayload: '   ',
      promoCode: 'GOLD20',
    });
    expect(outcome.status).toBe('verified');
  });
});
