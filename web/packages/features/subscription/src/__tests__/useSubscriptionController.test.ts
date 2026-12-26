import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  errResult,
  okResult,
  type AuthRepository,
  type SubscriptionPlan,
  type ValidatePromoResult,
} from '@aispeaking/domain';
import type { UseSubscriptionControllerDeps } from '../useSubscriptionController.js';
import { useSubscriptionController } from '../useSubscriptionController.js';

const PLANS: readonly SubscriptionPlan[] = [
  {
    id: 'plan-1m',
    type: '1_MONTH',
    titleFa: 'اشتراک ۱ ماهه',
    durationDays: 30,
    priceTomans: 79_000,
    discountPercent: 39,
    originalPriceTomans: 129_000,
    badge: null,
  },
  {
    id: 'plan-3m',
    type: '3_MONTHS',
    titleFa: 'اشتراک ۳ ماهه ویژه',
    durationDays: 90,
    priceTomans: 195_000,
    discountPercent: 50,
    originalPriceTomans: 387_000,
    badge: 'محبوب‌ترین',
  },
  {
    id: 'plan-6m',
    type: '6_MONTHS',
    titleFa: 'اشتراک ۶ ماهه طلایی',
    durationDays: 180,
    priceTomans: 348_000,
    discountPercent: 55,
    originalPriceTomans: 774_000,
    badge: 'بهترین ارزش',
  },
];

const PROMO_RESULT: ValidatePromoResult = {
  promoCode: 'GOLD20',
  discountPercent: 20,
  discountType: 'PERCENTAGE',
  discountAmountTomans: 39_000,
  originalPriceTomans: 195_000,
  finalPriceTomans: 156_000,
  dynamicDiscountToken: null,
  bonusDays: 0,
  userMessage: null,
  message: 'کد تخفیف اعمال شد',
};

interface Harness {
  readonly deps: UseSubscriptionControllerDeps;
  readonly tokenRef: { value: string | null };
  readonly onEffect: ReturnType<typeof vi.fn>;
}

function buildHarness(getTokenValue: string | null = null): Harness {
  const tokenRef = { value: getTokenValue };
  const onEffect = vi.fn();
  const deps = {
    getSubscriptionPlansUseCase: { execute: vi.fn(async () => okResult([...PLANS])) },
    checkSubscriptionStatusUseCase: {
      execute: vi.fn(async () =>
        okResult({ isSubscriber: false, planType: null, expiresAt: null, remainingDays: 0 }),
      ),
    },
    validatePromoCodeUseCase: { execute: vi.fn(async () => okResult(PROMO_RESULT)) },
    createDirectCheckoutUseCase: {
      execute: vi.fn(async () =>
        okResult({ paymentUrl: 'https://gateway/pay', transactionId: 'tx', amountTomans: 156_000 }),
      ),
    },
    sendOtpUseCase: { execute: vi.fn(async () => okResult(60)) },
    verifyOtpUseCase: {
      execute: vi.fn(async () =>
        okResult({
          uid: 'u1',
          nickName: '',
          firstName: '',
          lastName: '',
          mobile: '09123456789',
          gender: null,
          languageLevel: '',
          score: 0,
          avatar: '',
        }),
      ),
    },
    syncGuestProgressUseCase: { execute: vi.fn(async () => okResult([])) },
    authRepository: {
      getToken: vi.fn(async () => tokenRef.value),
    } as unknown as AuthRepository,
    onEffect,
  } as unknown as UseSubscriptionControllerDeps;
  return { deps, tokenRef, onEffect };
}

describe('useSubscriptionController', () => {
  it('loads plans and defaults to the 3-month plan without fetching status for guests', async () => {
    const { deps } = buildHarness(null);
    const { result } = renderHook(() => useSubscriptionController(deps));

    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    expect(result.current.uiState.plans).toHaveLength(3);
    expect(result.current.uiState.selectedPlanId).toBe('plan-3m');
    expect(deps.authRepository.getToken).toHaveBeenCalled();
    expect(deps.checkSubscriptionStatusUseCase.execute).not.toHaveBeenCalled();
  });

  it('fetches status and selects the active plan for authenticated subscribers', async () => {
    const { deps } = buildHarness('jwt');
    (deps.checkSubscriptionStatusUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValue(
      okResult({ isSubscriber: true, planType: '6_MONTHS', expiresAt: '2027-01-01', remainingDays: 42 }),
    );

    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    expect(deps.checkSubscriptionStatusUseCase.execute).toHaveBeenCalledTimes(1);
    expect(result.current.uiState.selectedPlanId).toBe('plan-6m');
    expect(result.current.uiState.currentStatus?.isSubscriber).toBe(true);
  });

  it('applies and clears a promo code without a spurious validate request on clear', async () => {
    const { deps } = buildHarness(null);
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'GOLD20' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));

    await waitFor(() => expect(result.current.uiState.appliedDiscountPercent).toBe(20));
    expect(deps.validatePromoCodeUseCase.execute).toHaveBeenCalledWith(
      'GOLD20',
      'plan-3m',
      'DIRECT_WEB',
    );
    expect(result.current.uiState.promoFeedbackMessage).toBe('کد تخفیف اعمال شد');

    act(() => result.current.processIntent({ type: 'CLEAR_PROMO_CODE' }));

    expect(result.current.uiState.appliedDiscountPercent).toBe(0);
    expect(result.current.uiState.promoCodeInput).toBe('');
    expect(result.current.uiState.promoFeedbackMessage).toBeNull();
    expect(deps.validatePromoCodeUseCase.execute).toHaveBeenCalledTimes(1);
  });

  it('marks promo failures as errors', async () => {
    const { deps } = buildHarness(null);
    (deps.validatePromoCodeUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValue(
      errResult({
        kind: 'BAD_REQUEST',
        message: 'کد تخفیف واردشده وجود ندارد',
        httpStatus: 400,
      }),
    );
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'NOPE' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));

    await waitFor(() => expect(result.current.uiState.isPromoError).toBe(true));
    expect(result.current.uiState.promoFeedbackMessage).toBe('کد تخفیف واردشده وجود ندارد');
  });

  it('opens the guest register sheet instead of checking out without a token', async () => {
    const { deps } = buildHarness(null);
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));

    await waitFor(() => expect(result.current.uiState.showRegisterSheet).toBe(true));
    expect(deps.createDirectCheckoutUseCase.execute).not.toHaveBeenCalled();
    expect(result.current.uiState.registerStep).toBe(1);
  });

  it('emits OPEN_PAYMENT_URL for an authenticated checkout', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));

    await waitFor(() => expect(onEffect).toHaveBeenCalledWith({ type: 'OPEN_PAYMENT_URL', url: 'https://gateway/pay' }));
    expect(deps.createDirectCheckoutUseCase.execute).toHaveBeenCalledWith('plan-3m', undefined);
    expect(result.current.uiState.isPurchasing).toBe(false);
  });

  it('completes the OTP registration then auto-continues checkout', async () => {
    const { deps, tokenRef, onEffect } = buildHarness(null);
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));
    await waitFor(() => expect(result.current.uiState.showRegisterSheet).toBe(true));

    // User completes OTP; the token becomes available afterwards.
    tokenRef.value = 'jwt';
    act(() => result.current.processIntent({ type: 'SEND_REGISTER_OTP', phone: '09123456789' }));
    await waitFor(() => expect(result.current.uiState.registerStep).toBe(2));

    act(() => result.current.processIntent({ type: 'VERIFY_REGISTER_OTP', phone: '09123456789', otp: '12345' }));

    await waitFor(() =>
      expect(onEffect).toHaveBeenCalledWith({ type: 'OPEN_PAYMENT_URL', url: 'https://gateway/pay' }),
    );
    expect(deps.verifyOtpUseCase.execute).toHaveBeenCalledWith('09123456789', '12345');
    expect(deps.syncGuestProgressUseCase.execute).toHaveBeenCalledTimes(1);
    expect(deps.createDirectCheckoutUseCase.execute).toHaveBeenCalledTimes(1);
    expect(result.current.uiState.showRegisterSheet).toBe(false);
  });

  it('emits NAVIGATE_BACK on BACK_CLICKED', async () => {
    const { deps, onEffect } = buildHarness(null);
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'BACK_CLICKED' }));

    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });

  it('prevents duplicate checkout calls on rapid double-tap', async () => {
    const { deps } = buildHarness('jwt');
    let resolveCheckout!: (v: unknown) => void;
    (deps.createDirectCheckoutUseCase.execute as ReturnType<typeof vi.fn>).mockImplementation(
      () => new Promise((resolve) => { resolveCheckout = resolve; }),
    );
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' });
      result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' });
    });

    await waitFor(() => expect(deps.createDirectCheckoutUseCase.execute).toHaveBeenCalledTimes(1));
    await act(async () => {
      resolveCheckout(okResult({ paymentUrl: 'https://gateway/pay', transactionId: 'tx', amountTomans: 92_000 }));
    });
  });

  it('preserves and revalidates applied promo when switching plans, clearing only if rejected, and blocks checkout if plans failed to load', async () => {
    const { deps } = buildHarness('jwt');
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'GOLD20' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));
    await waitFor(() => expect(result.current.uiState.appliedDiscountPercent).toBe(20));

    // Valid on the new plan: discount stays intact and is silently revalidated.
    act(() => result.current.processIntent({ type: 'SELECT_PLAN', planId: 'plan-6m' }));
    expect(result.current.uiState.selectedPlanId).toBe('plan-6m');
    expect(result.current.uiState.appliedDiscountPercent).toBe(20);
    await waitFor(() =>
      expect(deps.validatePromoCodeUseCase.execute).toHaveBeenCalledWith(
        'GOLD20',
        'plan-6m',
        'DIRECT_WEB',
      ),
    );
    expect(result.current.uiState.appliedDiscountPercent).toBe(20);
    expect(result.current.uiState.isPromoError).toBe(false);

    // Rejected on the next plan: clears discount and surfaces error message.
    (deps.validatePromoCodeUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      errResult({
        kind: 'BAD_REQUEST',
        message: 'این کد برای این پلن معتبر نیست',
        httpStatus: 400,
      }),
    );
    act(() => result.current.processIntent({ type: 'SELECT_PLAN', planId: 'plan-1m' }));
    await waitFor(() => expect(result.current.uiState.isPromoError).toBe(true));
    expect(result.current.uiState.appliedDiscountPercent).toBe(0);
    expect(result.current.uiState.promoFeedbackMessage).toBe('این کد برای این پلن معتبر نیست');

    const emptyHarness = buildHarness('jwt');
    (emptyHarness.deps.getSubscriptionPlansUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValue(
      errResult({ kind: 'BAD_REQUEST', message: 'خطای شبکه', httpStatus: 500 }),
    );
    const { result: emptyResult } = renderHook(() => useSubscriptionController(emptyHarness.deps));
    await waitFor(() => expect(emptyResult.current.uiState.isLoading).toBe(false));

    act(() => emptyResult.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));
    await waitFor(() => expect(emptyResult.current.uiState.snackbarMessage).not.toBeNull());
    expect(emptyHarness.deps.createDirectCheckoutUseCase.execute).not.toHaveBeenCalled();
  });

  it('preserves applied promo code when purchasing a different plan directly via PURCHASE_SELECTED_PLAN planId', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    const { result } = renderHook(() => useSubscriptionController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'GOLD20' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));
    await waitFor(() => expect(result.current.uiState.appliedDiscountPercent).toBe(20));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN', planId: 'plan-6m' }));

    await waitFor(() =>
      expect(onEffect).toHaveBeenCalledWith({ type: 'OPEN_PAYMENT_URL', url: 'https://gateway/pay' }),
    );
    expect(deps.validatePromoCodeUseCase.execute).toHaveBeenLastCalledWith(
      'GOLD20',
      'plan-6m',
      'DIRECT_WEB',
    );
    expect(deps.createDirectCheckoutUseCase.execute).toHaveBeenCalledWith('plan-6m', 'GOLD20');
  });

  it('routes CAFE_BAZAAR channel through BillingGateway with dynamicDiscountToken and never calls ZarinPal direct-checkout', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    const bazaarGateway = {
      market: 'CAFE_BAZAAR' as const,
      purchase: vi.fn(async () => ({
        status: 'verified' as const,
        transactionId: 'tx-bazaar-1',
        orderId: 'ord-1',
        planId: 'plan-3m',
        planTitle: 'اشتراک ۳ ماهه ویژه',
        market: 'CAFE_BAZAAR' as const,
      })),
    };
    (deps.validatePromoCodeUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      okResult({
        ...PROMO_RESULT,
        dynamicDiscountToken: 'dyn-token-xyz',
      }),
    );

    const { result } = renderHook(() =>
      useSubscriptionController({ ...deps, billingGateway: bazaarGateway }),
    );
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'GOLD20' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));
    await waitFor(() =>
      expect(result.current.uiState.dynamicDiscountToken).toBe('dyn-token-xyz'),
    );
    expect(deps.validatePromoCodeUseCase.execute).toHaveBeenCalledWith(
      'GOLD20',
      'plan-3m',
      'CAFE_BAZAAR',
    );

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));
    await waitFor(() => expect(bazaarGateway.purchase).toHaveBeenCalledTimes(1));

    expect(bazaarGateway.purchase).toHaveBeenCalledWith({
      plan: PLANS[1],
      promoCode: 'GOLD20',
      dynamicDiscountToken: 'dyn-token-xyz',
    });
    expect(deps.createDirectCheckoutUseCase.execute).not.toHaveBeenCalled();
    expect(onEffect).toHaveBeenCalledWith({
      type: 'NAVIGATE_TO_PAYMENT_RESULT',
      params: {
        status: 'success',
        paymentStatus: 'OK',
        refId: 'tx-bazaar-1',
        orderId: 'ord-1',
        plan: 'plan-3m',
        planTitle: 'اشتراک ۳ ماهه ویژه',
        error: null,
        market: 'CAFE_BAZAAR',
      },
    });
  });

  it('routes MYKET channel with bonusDays/userMessage and handles user cancellation cleanly', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    const myketGateway = {
      market: 'MYKET' as const,
      purchase: vi.fn(async () => ({
        status: 'cancelled' as const,
        message: 'پرداخت در مایکت لغو شد.',
      })),
    };
    (deps.validatePromoCodeUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      okResult({
        ...PROMO_RESULT,
        promoCode: 'BONUS15',
        discountPercent: 0,
        bonusDays: 15,
        userMessage: '۱۵ روز هدیه پس از خرید در مایکت فعال می‌شود.',
      }),
    );

    const { result } = renderHook(() =>
      useSubscriptionController({ ...deps, billingGateway: myketGateway }),
    );
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'ON_PROMO_CODE_CHANGED', code: 'BONUS15' }));
    act(() => result.current.processIntent({ type: 'APPLY_PROMO_CODE' }));
    await waitFor(() => expect(result.current.uiState.promoBonusDays).toBe(15));
    expect(deps.validatePromoCodeUseCase.execute).toHaveBeenCalledWith(
      'BONUS15',
      'plan-3m',
      'MYKET',
    );
    expect(result.current.uiState.promoFeedbackMessage).toBe(
      '۱۵ روز هدیه پس از خرید در مایکت فعال می‌شود.',
    );

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));
    await waitFor(() => expect(myketGateway.purchase).toHaveBeenCalledTimes(1));
    expect(myketGateway.purchase).toHaveBeenCalledWith({
      plan: PLANS[1],
      promoCode: 'BONUS15',
      dynamicDiscountToken: null,
    });
    expect(deps.createDirectCheckoutUseCase.execute).not.toHaveBeenCalled();
    expect(onEffect).toHaveBeenCalledWith({
      type: 'NAVIGATE_TO_PAYMENT_RESULT',
      params: {
        status: 'cancelled',
        paymentStatus: 'CANCELLED',
        refId: null,
        orderId: null,
        plan: 'plan-3m',
        planTitle: 'اشتراک ۳ ماهه ویژه',
        error: 'پرداخت در مایکت لغو شد.',
        market: 'MYKET',
      },
    });
    expect(result.current.uiState.isPurchasing).toBe(false);
  });

  it('routes billing gateway errors to payment result screen with error message and market', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    const bazaarGateway = {
      market: 'CAFE_BAZAAR' as const,
      purchase: vi.fn(async () => ({
        status: 'error' as const,
        message: 'این رسید قبلاً استفاده شده است',
      })),
    };

    const { result } = renderHook(() =>
      useSubscriptionController({ ...deps, billingGateway: bazaarGateway }),
    );
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN' }));
    await waitFor(() =>
      expect(onEffect).toHaveBeenCalledWith({
        type: 'NAVIGATE_TO_PAYMENT_RESULT',
        params: {
          status: 'failed',
          paymentStatus: 'FAILED',
          refId: null,
          orderId: null,
          plan: 'plan-3m',
          planTitle: 'اشتراک ۳ ماهه ویژه',
          error: 'این رسید قبلاً استفاده شده است',
          market: 'CAFE_BAZAAR',
        },
      }),
    );
    expect(result.current.uiState.isPurchasing).toBe(false);
  });

  it('blocks purchasing any plan for active CAFE_BAZAAR subscribers', async () => {
    const { deps, onEffect } = buildHarness('jwt');
    (deps.checkSubscriptionStatusUseCase.execute as ReturnType<typeof vi.fn>).mockResolvedValue(
      okResult({ isSubscriber: true, planType: '1_MONTH', expiresAt: '2027-01-01', remainingDays: 20 }),
    );
    const bazaarGateway = {
      market: 'CAFE_BAZAAR' as const,
      purchase: vi.fn(),
    };

    const { result } = renderHook(() =>
      useSubscriptionController({ ...deps, billingGateway: bazaarGateway }),
    );
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => result.current.processIntent({ type: 'PURCHASE_SELECTED_PLAN', planId: 'plan-3m' }));
    await waitFor(() => expect(result.current.uiState.snackbarMessage).toContain('اشتراک فعال'));
    expect(bazaarGateway.purchase).not.toHaveBeenCalled();
    expect(onEffect).not.toHaveBeenCalled();
  });
});
