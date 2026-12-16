import { describe, expect, it, vi } from 'vitest';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type {
  DirectCheckoutResult,
  SubscriptionPlan,
  ValidatePromoResult,
} from '../models/subscription.js';
import {
  calculateDiscountedPrice,
  calculateMonthlyEquivalent,
  DEFAULT_SUBSCRIPTION_PLANS,
  formatTomansFa,
  isPlanCurrentlyActive,
  resolveActivePlanTitle,
  resolveDiscountPercent,
  resolveMarketLabel,
  resolvePaymentResultStatus,
  resolvePlanAccentColor,
  resolvePlanSubtitle,
} from '../models/subscription.js';
import type { SubscriptionRepository } from '../repositories/subscriptionRepository.js';
import {
  CreateDirectCheckoutUseCase,
  GetSubscriptionPlansUseCase,
  ValidatePromoCodeUseCase,
} from '../usecases/subscriptionUseCases.js';

function createMockSubscriptionRepository(
  overrides: Partial<SubscriptionRepository> = {},
): SubscriptionRepository {
  return {
    getSubscriptionStatus: vi.fn(async () =>
      okResult({ isSubscriber: false, planType: null, expiresAt: null, remainingDays: 0 }),
    ),
    getSubscriptionPlans: vi.fn(async () => okResult<SubscriptionPlan[]>([])),
    validatePromoCode: vi.fn(async () =>
      errResult<ValidatePromoResult>(createAppError('BAD_REQUEST', 'invalid', 400)),
    ),
    createDirectCheckout: vi.fn(async () =>
      errResult<DirectCheckoutResult>(createAppError('UNKNOWN', 'not implemented')),
    ),
    verifyMarketPurchase: vi.fn(async () =>
      errResult(createAppError('UNKNOWN', 'not implemented')),
    ),
    ...overrides,
  };
}

const [plan1m = DEFAULT_SUBSCRIPTION_PLANS[0]!, plan3m = DEFAULT_SUBSCRIPTION_PLANS[1]!, plan6m = DEFAULT_SUBSCRIPTION_PLANS[2]!] =
  DEFAULT_SUBSCRIPTION_PLANS;

describe('subscription plan helpers', () => {
  it('resolves the tier accent colors for 1m/3m/6m', () => {
    expect(resolvePlanAccentColor(plan1m)).toBe('#FF7A45');
    expect(resolvePlanAccentColor(plan3m)).toBe('#22C55E');
    expect(resolvePlanAccentColor(plan6m)).toBe('#0EA5E9');
  });

  it('resolves tier subtitles for 1m/3m/6m', () => {
    expect(resolvePlanSubtitle(plan1m)).toContain('شروع سریع');
    expect(resolvePlanSubtitle(plan3m)).toContain('مسیر کامل');
    expect(resolvePlanSubtitle(plan6m)).toContain('تسلط جامع');
  });

  it('applies and guards the discount percent', () => {
    expect(calculateDiscountedPrice(plan3m, 20)).toBe(Math.floor((115_000 * 80) / 100));
    expect(calculateDiscountedPrice(plan3m, 0)).toBe(115_000);
    expect(calculateDiscountedPrice(plan3m, 100)).toBe(0);
  });

  it('computes monthly equivalents only for 60+ day plans', () => {
    expect(calculateMonthlyEquivalent(plan1m, 65_000)).toBeNull();
    expect(calculateMonthlyEquivalent(plan3m, 115_000)).toBe(Math.floor(115_000 / 3));
    expect(calculateMonthlyEquivalent(plan6m, 200_000)).toBe(Math.floor(200_000 / 6));
  });

  it('resolves the advertised discount percent (promo-aware)', () => {
    expect(resolveDiscountPercent(plan3m, plan3m.priceTomans)).toBe(62);
    // A promo final price lower than the original shows the deeper discount
    expect(resolveDiscountPercent(plan3m, 60_000)).toBe(
      Math.round(((299_000 - 60_000) * 100) / 299_000),
    );
  });

  it('matches the active plan by type/id or tier digit', () => {
    expect(isPlanCurrentlyActive({ isSubscriber: true, planType: '3_MONTHS', remainingDays: 10 }, plan3m)).toBe(true);
    expect(isPlanCurrentlyActive({ isSubscriber: true, planType: 'plan-6m', remainingDays: 10 }, plan6m)).toBe(true);
    expect(isPlanCurrentlyActive({ isSubscriber: true, planType: '1_MONTH', remainingDays: 10 }, plan1m)).toBe(true);
    expect(isPlanCurrentlyActive({ isSubscriber: false, planType: null, remainingDays: 0 }, plan3m)).toBe(false);
    expect(resolveActivePlanTitle(DEFAULT_SUBSCRIPTION_PLANS, { isSubscriber: true, planType: '6_MONTHS', remainingDays: 10 })).toBe(
      'اشتراک ۶ ماهه طلایی',
    );
  });

  it('formats Tomans in grouped Persian digits and maps markets/statuses', () => {
    expect(formatTomansFa(115_000)).toBe('۱۱۵,۰۰۰');
    expect(formatTomansFa(1_250_000)).toBe('۱,۲۵۰,۰۰۰');
    expect(resolveMarketLabel('ZARINPAL')).toContain('زرین');
    expect(resolveMarketLabel('CAFE_BAZAAR')).toContain('کافه بازار');
    expect(resolveMarketLabel('PROMO')).toContain('۱۰۰');
    expect(resolvePaymentResultStatus('success')).toBe('success');
    expect(resolvePaymentResultStatus('cancelled')).toBe('cancelled');
    expect(resolvePaymentResultStatus(undefined)).toBe('failed');
  });
});

describe('GetSubscriptionPlansUseCase', () => {
  it('forwards the repository plans and propagates failures', async () => {
    const plans = [plan1m, plan3m, plan6m];
    const repo = createMockSubscriptionRepository({
      getSubscriptionPlans: vi.fn(async () => okResult(plans)),
    });
    const result = await new GetSubscriptionPlansUseCase(repo).execute();
    expect(repo.getSubscriptionPlans).toHaveBeenCalledTimes(1);
    expect(result).toEqual(okResult(plans));

    const networkError = createAppError('NETWORK_UNAVAILABLE', 'اتصال برقرار نشد');
    const failRepo = createMockSubscriptionRepository({
      getSubscriptionPlans: vi.fn(async () => errResult<SubscriptionPlan[]>(networkError)),
    });
    expect(await new GetSubscriptionPlansUseCase(failRepo).execute()).toEqual(errResult(networkError));
  });
});

describe('ValidatePromoCodeUseCase', () => {
  it('rejects an empty code without hitting the repository', async () => {
    const repo = createMockSubscriptionRepository();
    const result = await new ValidatePromoCodeUseCase(repo).execute('   ', 'plan-3m');
    expect(repo.validatePromoCode).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });

  it('trims the code and forwards planId/market', async () => {
    const promo: ValidatePromoResult = {
      promoCode: 'GOLD20',
      discountPercent: 20,
      discountType: 'PERCENTAGE',
      discountAmountTomans: 23_000,
      originalPriceTomans: 115_000,
      finalPriceTomans: 92_000,
      dynamicDiscountToken: null,
      bonusDays: 0,
      userMessage: null,
      message: 'اعمال شد',
    };
    const repo = createMockSubscriptionRepository({
      validatePromoCode: vi.fn(async () => okResult(promo)),
    });
    const result = await new ValidatePromoCodeUseCase(repo).execute('  GOLD20 ', 'plan-3m', 'DIRECT_WEB');
    expect(repo.validatePromoCode).toHaveBeenCalledWith('GOLD20', 'plan-3m', 'DIRECT_WEB');
    expect(result).toEqual(okResult(promo));
  });
});

describe('CreateDirectCheckoutUseCase', () => {
  it('rejects an empty planId', async () => {
    const repo = createMockSubscriptionRepository();
    const result = await new CreateDirectCheckoutUseCase(repo).execute('  ');
    expect(repo.createDirectCheckout).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });

  it('normalizes the promo code (blank -> undefined) and returns paymentUrl', async () => {
    const checkout: DirectCheckoutResult = {
      paymentUrl: 'https://staging.aispeaking.ir/app/payment-result?status=success',
      transactionId: 'tx-1',
      amountTomans: 92_000,
    };
    const repo = createMockSubscriptionRepository({
      createDirectCheckout: vi.fn(async () => okResult(checkout)),
    });
    const useCase = new CreateDirectCheckoutUseCase(repo);

    const withPromo = await useCase.execute('plan-3m', ' GOLD20 ');
    expect(repo.createDirectCheckout).toHaveBeenCalledWith('plan-3m', 'GOLD20');
    expect(withPromo).toEqual(okResult(checkout));

    await useCase.execute('plan-1m', '   ');
    expect(repo.createDirectCheckout).toHaveBeenLastCalledWith('plan-1m', undefined);
  });
});
