import { describe, expect, it, vi } from 'vitest';
import { SubscriptionApi } from '../api/subscriptionApi.js';
import { HttpClient } from '../http/httpClient.js';
import { SubscriptionRepositoryImpl } from '../repositories/subscriptionRepositoryImpl.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('SubscriptionRepositoryImpl', () => {
  it('maps the plans list and calls the public plans endpoint without an auth header', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: [
          {
            id: 'plan-1m',
            type: '1_MONTH',
            titleFa: 'اشتراک ۱ ماهه',
            durationDays: 30,
            priceTomans: 79000,
            discountPercent: 39,
            originalPriceTomans: 129000,
            badge: null,
          },
          {
            id: 'plan-3m',
            type: '3_MONTHS',
            titleFa: 'اشتراک ۳ ماهه ویژه',
            durationDays: 90,
            priceTomans: 195000,
            originalPriceTomans: 387000,
            discountPercent: 50,
            badge: 'محبوب‌ترین',
          },
        ],
      }),
    );
    const repo = new SubscriptionRepositoryImpl(
      new SubscriptionApi(new HttpClient({ baseUrl: '', fetchImpl: fetchMock })),
    );

    const result = await repo.getSubscriptionPlans();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v2/subscriptions/plans');
    expect((init?.headers as Record<string, string>).Authorization).toBeUndefined();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        id: 'plan-1m',
        type: '1_MONTH',
        titleFa: 'اشتراک ۱ ماهه',
        durationDays: 30,
        priceTomans: 79000,
        discountPercent: 39,
        originalPriceTomans: 129000,
        badge: null,
      });
      expect(result.data[1]?.badge).toBe('محبوب‌ترین');
    }
  });

  it('validates a promo code with the correct payload and maps the result', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          promoCode: 'GOLD20',
          discountPercent: 20,
          discountType: 'PERCENTAGE',
          discountAmountTomans: 39000,
          originalPriceTomans: 195000,
          finalPriceTomans: 156000,
          dynamicDiscountToken: null,
          bonusDays: 0,
          userMessage: null,
          message: 'کد تخفیف اعمال شد',
        },
      }),
    );
    const repo = new SubscriptionRepositoryImpl(
      new SubscriptionApi(new HttpClient({ baseUrl: '', fetchImpl: fetchMock })),
    );

    const result = await repo.validatePromoCode('GOLD20', 'plan-3m', 'DIRECT_WEB');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v2/subscriptions/validate-promo');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(init?.body as string)).toEqual({
      promoCode: 'GOLD20',
      planId: 'plan-3m',
      market: 'DIRECT_WEB',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.discountPercent).toBe(20);
      expect(result.data.finalPriceTomans).toBe(156000);
    }
  });

  it('creates a direct checkout with the auth header and maps the payment url', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: {
          paymentUrl: 'https://gateway.zarinpal.com/pg/StartPay/A000',
          transactionId: 'tx-42',
          amountTomans: 195000,
        },
      }),
    );
    const repo = new SubscriptionRepositoryImpl(
      new SubscriptionApi(
        new HttpClient({ baseUrl: '', getToken: () => 'jwt-token', fetchImpl: fetchMock }),
      ),
    );

    const result = await repo.createDirectCheckout('plan-3m', 'GOLD20');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v2/subscriptions/direct-checkout');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer jwt-token');
    expect(JSON.parse(init?.body as string)).toEqual({ planId: 'plan-3m', promoCode: 'GOLD20' });
    expect(result).toEqual({
      ok: true,
      data: {
        paymentUrl: 'https://gateway.zarinpal.com/pg/StartPay/A000',
        transactionId: 'tx-42',
        amountTomans: 195000,
      },
    });
  });

  it('maps an invalid promo 400 response into a BAD_REQUEST error result', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'کد تخفیف واردشده وجود ندارد', errorCode: 400 }, 400),
    );
    const repo = new SubscriptionRepositoryImpl(
      new SubscriptionApi(new HttpClient({ baseUrl: '', fetchImpl: fetchMock })),
    );

    const result = await repo.validatePromoCode('NOPE');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('BAD_REQUEST');
      expect(result.error.httpStatus).toBe(400);
    }
  });

  it('propagates network failures from the direct checkout call', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError('offline');
    });
    const repo = new SubscriptionRepositoryImpl(
      new SubscriptionApi(new HttpClient({ baseUrl: '', fetchImpl: fetchMock })),
    );

    const result = await repo.createDirectCheckout('plan-1m');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('NETWORK_UNAVAILABLE');
    }
  });
});
