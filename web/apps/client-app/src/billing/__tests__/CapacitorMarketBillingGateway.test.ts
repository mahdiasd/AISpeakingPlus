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
});
