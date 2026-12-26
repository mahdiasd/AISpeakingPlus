import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SELECTED_PLAN_ID,
  DEFAULT_SUBSCRIPTION_PLANS,
  formatTomansFa,
  isPlanCurrentlyActive,
  type BillingGateway,
  type CheckSubscriptionStatusUseCase,
  type CreateDirectCheckoutUseCase,
  type GetSubscriptionPlansUseCase,
  type SendOtpUseCase,
  type SubscriptionPlan,
  type SyncGuestProgressUseCase,
  type ValidatePromoCodeUseCase,
  type VerifyOtpUseCase,
} from '@aispeaking/domain';
import type { AuthRepository } from '@aispeaking/domain';
import type {
  SubscriptionEffect,
  SubscriptionIntent,
  SubscriptionUiState,
} from './SubscriptionContract.js';

export interface UseSubscriptionControllerDeps {
  readonly getSubscriptionPlansUseCase: GetSubscriptionPlansUseCase;
  readonly checkSubscriptionStatusUseCase: CheckSubscriptionStatusUseCase;
  readonly validatePromoCodeUseCase: ValidatePromoCodeUseCase;
  readonly createDirectCheckoutUseCase: CreateDirectCheckoutUseCase;
  readonly billingGateway?: BillingGateway;
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly authRepository: AuthRepository;
  readonly onEffect: (effect: SubscriptionEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

const INITIAL_STATE: SubscriptionUiState = {
  isLoading: true,
  plans: [],
  selectedPlanId: DEFAULT_SELECTED_PLAN_ID,
  currentStatus: null,
  promoCodeInput: '',
  appliedDiscountPercent: 0,
  promoBonusDays: 0,
  dynamicDiscountToken: null,
  promoFeedbackMessage: null,
  isPromoError: false,
  isPromoLoading: false,
  isPurchasing: false,
  purchaseProgressMessage: null,
  errorMessage: null,
  snackbarMessage: null,
  showRegisterSheet: false,
  isRegisterLoading: false,
  registerStep: 1,
  registerError: null,
};

function resolveEffectivePlans(plans: readonly SubscriptionPlan[]): readonly SubscriptionPlan[] {
  return plans.length > 0 ? plans : DEFAULT_SUBSCRIPTION_PLANS;
}

function resolveSelectedPlan(state: SubscriptionUiState): SubscriptionPlan | null {
  const effectivePlans = resolveEffectivePlans(state.plans);
  return (
    effectivePlans.find((plan) => plan.id === state.selectedPlanId) ??
    effectivePlans[1] ??
    effectivePlans[0] ??
    null
  );
}

export function useSubscriptionController(deps: UseSubscriptionControllerDeps) {
  const [state, setState] = useState<SubscriptionUiState>(() => ({
    ...INITIAL_STATE,
    market: deps.billingGateway?.market ?? 'DIRECT_WEB',
  }));
  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const purchaseInFlightRef = useRef(false);
  const promoRequestIdRef = useRef(0);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const finalizePlans = useCallback(
    (
      loadedPlans: readonly SubscriptionPlan[],
      currentStatus: SubscriptionUiState['currentStatus'],
      plansError: string | null,
    ) => {
      const effectivePlans = resolveEffectivePlans(loadedPlans);
      const activePlan = currentStatus?.isSubscriber
        ? effectivePlans.find((plan) => {
            const st = currentStatus.planType?.toUpperCase().trim() ?? '';
            if (st.length === 0) return false;
            if (plan.type.toUpperCase() === st || plan.id.toUpperCase() === st) return true;
            return ['1', '3', '6'].some(
              (d) => st.includes(d) && (plan.type.includes(d) || plan.id.includes(d)),
            );
          })
        : undefined;

      setState((prev) => {
        const preferred = activePlan?.id ?? prev.selectedPlanId;
        const selectedExists = effectivePlans.some((plan) => plan.id === preferred);
        const fallbackId =
          (selectedExists ? preferred : effectivePlans[1]?.id) ?? effectivePlans[0]?.id ?? '';

        return {
          ...prev,
          isLoading: false,
          plans: loadedPlans,
          selectedPlanId: fallbackId,
          currentStatus,
          errorMessage: plansError,
        };
      });
    },
    [],
  );

  const loadData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    const { getSubscriptionPlansUseCase, checkSubscriptionStatusUseCase, authRepository } =
      depsRef.current;

    setState((prev) => ({ ...prev, isLoading: prev.plans.length === 0, errorMessage: null }));

    try {
      const plansResult = await getSubscriptionPlansUseCase.execute();
      if (!isMountedRef.current) return;

      const loadedPlans = plansResult.ok ? plansResult.data : [];
      const plansError = plansResult.ok
        ? null
        : plansResult.error.message ||
          'خطا در دریافت لیست پلن‌های اشتراک. لطفاً اتصال اینترنت خود را بررسی کنید.';

      // Guest-safe: only fetch status when a token exists (never trigger 401 in guest mode).
      let currentStatus: SubscriptionUiState['currentStatus'] = null;
      const token = await authRepository.getToken();
      if (!isMountedRef.current) return;
      if (token && token.trim().length > 0) {
        const statusResult = await checkSubscriptionStatusUseCase.execute();
        if (!isMountedRef.current) return;
        currentStatus = statusResult.ok ? statusResult.data : null;
      }

      finalizePlans(loadedPlans, currentStatus, plansError);
      depsRef.current.onAnalyticsEvent?.('subscription_plans_viewed', {
        source: 'route',
        market: (depsRef.current.billingGateway?.market ?? 'DIRECT_WEB').toLowerCase(),
      });
    } finally {
      inFlightRef.current = false;
    }
  }, [finalizePlans]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!state.snackbarMessage) return;
    const timer = setTimeout(() => {
      setState((prev) => ({ ...prev, snackbarMessage: null }));
    }, 3500);
    return () => clearTimeout(timer);
  }, [state.snackbarMessage]);

  const validatePromoForPlan = useCallback(
    async (rawCode: string, planId: string, options?: { readonly silent?: boolean }) => {
      const requestId = ++promoRequestIdRef.current;
      if (!options?.silent) {
        setState((prev) => ({ ...prev, isPromoLoading: true, promoFeedbackMessage: null }));
      }

      const market = depsRef.current.billingGateway?.market ?? 'DIRECT_WEB';
      const result = await depsRef.current.validatePromoCodeUseCase.execute(
        rawCode,
        planId,
        market,
      );
      if (!isMountedRef.current || promoRequestIdRef.current !== requestId) return null;

      if (result.ok) {
        const { discountPercent, bonusDays, dynamicDiscountToken, userMessage, message } =
          result.data;
        const fallbackBonusMessage =
          bonusDays > 0 ? `${formatTomansFa(bonusDays)} روز هدیه پس از خرید اضافه می‌شود.` : message;
        if (!options?.silent) {
          depsRef.current.onAnalyticsEvent?.('promo_code_applied', {
            success: true,
            discount_percent: discountPercent,
          });
        }
        setState((prev) => ({
          ...prev,
          isPromoLoading: false,
          appliedDiscountPercent: discountPercent,
          promoBonusDays: bonusDays,
          dynamicDiscountToken,
          promoCodeInput: result.data.promoCode || prev.promoCodeInput,
          promoFeedbackMessage: userMessage ?? fallbackBonusMessage,
          isPromoError: false,
        }));
      } else {
        if (!options?.silent) {
          depsRef.current.onAnalyticsEvent?.('promo_code_applied', {
            success: false,
          });
        }
        setState((prev) => ({
          ...prev,
          isPromoLoading: false,
          appliedDiscountPercent: 0,
          promoBonusDays: 0,
          dynamicDiscountToken: null,
          promoFeedbackMessage: result.error.message || 'کد تخفیف واردشده نامعتبر یا منقضی است',
          isPromoError: true,
        }));
      }
      return result;
    },
    [],
  );

  const applyPromoCode = useCallback(async () => {
    const rawCode = stateRef.current.promoCodeInput.trim();
    if (rawCode.length === 0) {
      setState((prev) => ({
        ...prev,
        promoFeedbackMessage: 'لطفاً کد تخفیف را وارد کنید',
        isPromoError: true,
      }));
      return;
    }

    await validatePromoForPlan(rawCode, stateRef.current.selectedPlanId);
  }, [validatePromoForPlan]);

  const purchaseSelectedPlan = useCallback(
    async (overridePlanId?: string) => {
      if (purchaseInFlightRef.current) return;
      purchaseInFlightRef.current = true;

      try {
        const { authRepository, billingGateway, createDirectCheckoutUseCase } = depsRef.current;
        const market = billingGateway?.market ?? 'DIRECT_WEB';

        const token = await authRepository.getToken();
        if (!isMountedRef.current) return;
        if (!token || token.trim().length === 0) {
          setState((prev) => ({
            ...prev,
            showRegisterSheet: true,
            registerStep: 1,
            registerError: null,
            isRegisterLoading: false,
          }));
          return;
        }

        if (stateRef.current.plans.length === 0) {
          const message = 'لیست پلن‌ها از سرور دریافت نشد. لطفاً صفحه را دوباره بارگذاری کنید.';
          setState((prev) => ({
            ...prev,
            errorMessage: message,
            snackbarMessage: message,
          }));
          return;
        }

        const prevSelectedPlanId = stateRef.current.selectedPlanId;
        const targetPlanId = overridePlanId ?? prevSelectedPlanId;
        const plan = resolveSelectedPlan({ ...stateRef.current, selectedPlanId: targetPlanId });
        if (!plan) return;

        const isAlreadySubscribed = stateRef.current.currentStatus?.isSubscriber === true;
        const isActivePlan = isPlanCurrentlyActive(stateRef.current.currentStatus, plan);
        if (isAlreadySubscribed && (isActivePlan || market === 'CAFE_BAZAAR')) {
          const lockMsg =
            'شما در حال حاضر اشتراک فعال دارید. پس از پایان دوره فعلی می‌توانید پلن جدید تهیه کنید.';
          setState((prev) => ({ ...prev, snackbarMessage: lockMsg }));
          return;
        }

        if (overridePlanId && overridePlanId !== prevSelectedPlanId) {
          setState((prev) => ({
            ...prev,
            selectedPlanId: overridePlanId,
          }));
        }

        const current = stateRef.current;
        const rawPromo =
          current.appliedDiscountPercent > 0 || current.promoBonusDays > 0
            ? current.promoCodeInput.trim()
            : '';
        const promoCode = rawPromo.length > 0 ? rawPromo : undefined;
        let dynamicDiscountToken = current.dynamicDiscountToken;

        const switchedPlan = Boolean(overridePlanId && overridePlanId !== prevSelectedPlanId);
        if (
          promoCode &&
          (switchedPlan || (market === 'CAFE_BAZAAR' && !dynamicDiscountToken))
        ) {
          const revalidated = await validatePromoForPlan(promoCode, plan.id, { silent: true });
          if (!isMountedRef.current) return;
          if (!revalidated || !revalidated.ok) return;
          dynamicDiscountToken = revalidated.data.dynamicDiscountToken;
        }

        setState((prev) => ({
          ...prev,
          isPurchasing: true,
          purchaseProgressMessage:
            market === 'DIRECT_WEB'
              ? 'در حال ایجاد شناسه پرداخت مستقیم...'
              : 'در حال اتصال به درگاه پرداخت مارکت...',
          errorMessage: null,
        }));
        depsRef.current.onAnalyticsEvent?.('subscription_purchase_started', {
          plan_id: plan.id,
          market: market.toLowerCase(),
          value: plan.priceTomans,
          currency: 'IRR',
        });

        if (billingGateway) {
          const outcome = await billingGateway.purchase({
            plan,
            promoCode,
            dynamicDiscountToken,
          });
        if (!isMountedRef.current) return;

        switch (outcome.status) {
          case 'redirect':
            setState((prev) => ({ ...prev, isPurchasing: false, purchaseProgressMessage: null }));
            depsRef.current.onEffect({ type: 'OPEN_PAYMENT_URL', url: outcome.url });
            return;
          case 'verified':
            setState((prev) => ({ ...prev, isPurchasing: false, purchaseProgressMessage: null }));
            depsRef.current.onAnalyticsEvent?.('subscription_purchase_success', {
              plan_id: outcome.planId,
              market: outcome.market.toLowerCase(),
              value: plan.priceTomans,
              currency: 'IRR',
              promo_applied: Boolean(promoCode),
            });
            depsRef.current.onAnalyticsEvent?.('purchase', {
              transaction_id: outcome.transactionId,
              item_id: outcome.planId,
              value: plan.priceTomans,
              currency: 'IRR',
            });
            depsRef.current.onEffect({
              type: 'NAVIGATE_TO_PAYMENT_RESULT',
              params: {
                status: 'success',
                paymentStatus: 'OK',
                refId: outcome.transactionId,
                orderId: outcome.orderId ?? null,
                plan: outcome.planId,
                planTitle: outcome.planTitle,
                error: null,
                market: outcome.market,
              },
            });
            return;
          case 'cancelled': {
            const cancelMsg = outcome.message || 'پرداخت توسط شما لغو شد.';
            depsRef.current.onAnalyticsEvent?.('subscription_purchase_failed', {
              plan_id: plan.id,
              market: market.toLowerCase(),
              error: 'cancelled',
            });
            setState((prev) => ({
              ...prev,
              isPurchasing: false,
              purchaseProgressMessage: null,
            }));
            depsRef.current.onEffect({
              type: 'NAVIGATE_TO_PAYMENT_RESULT',
              params: {
                status: 'cancelled',
                paymentStatus: 'CANCELLED',
                refId: null,
                orderId: null,
                plan: plan.id,
                planTitle: plan.titleFa,
                error: cancelMsg,
                market,
              },
            });
            return;
          }
          case 'unauthorized':
            setState((prev) => ({
              ...prev,
              isPurchasing: false,
              purchaseProgressMessage: null,
              showRegisterSheet: true,
              registerStep: 1,
              registerError:
                outcome.message || 'نشست کاربری شما منقضی شده است. لطفاً مجدداً وارد شوید.',
            }));
            return;
          case 'error':
            depsRef.current.onAnalyticsEvent?.('subscription_purchase_failed', {
              plan_id: plan.id,
              market: market.toLowerCase(),
              error: 'verify_failed',
            });
            setState((prev) => ({
              ...prev,
              isPurchasing: false,
              purchaseProgressMessage: null,
              errorMessage: outcome.message,
            }));
            depsRef.current.onEffect({
              type: 'NAVIGATE_TO_PAYMENT_RESULT',
              params: {
                status: 'failed',
                paymentStatus: 'FAILED',
                refId: null,
                orderId: null,
                plan: plan.id,
                planTitle: plan.titleFa,
                error: outcome.message,
                market,
              },
            });
            return;
        }
      }

      if (market !== 'DIRECT_WEB') {
        const errorMessage = 'درگاه پرداخت مارکت پیکربندی نشده است.';
        setState((prev) => ({
          ...prev,
          isPurchasing: false,
          purchaseProgressMessage: null,
          errorMessage,
          snackbarMessage: errorMessage,
        }));
        return;
      }

      const result = await createDirectCheckoutUseCase.execute(plan.id, promoCode);
      if (!isMountedRef.current) return;

      if (result.ok) {
        setState((prev) => ({ ...prev, isPurchasing: false, purchaseProgressMessage: null }));
        depsRef.current.onEffect({ type: 'OPEN_PAYMENT_URL', url: result.data.paymentUrl });
        return;
      }

      if (result.error.kind === 'UNAUTHORIZED') {
        setState((prev) => ({
          ...prev,
          isPurchasing: false,
          purchaseProgressMessage: null,
          showRegisterSheet: true,
          registerStep: 1,
          registerError: 'نشست کاربری شما منقضی شده است. لطفاً مجدداً وارد شوید.',
        }));
        return;
      }

      const errorMessage = result.error.message || 'خطا در برقراری ارتباط با درگاه پرداخت مستقیم';
      setState((prev) => ({
        ...prev,
        isPurchasing: false,
        purchaseProgressMessage: null,
        errorMessage,
      }));
      depsRef.current.onEffect({
        type: 'NAVIGATE_TO_PAYMENT_RESULT',
        params: {
          status: 'failed',
          paymentStatus: 'FAILED',
          refId: null,
          orderId: null,
          plan: plan.id,
          planTitle: plan.titleFa,
          error: errorMessage,
          market: 'DIRECT_WEB',
        },
      });
      } finally {
        purchaseInFlightRef.current = false;
      }
    },
    [validatePromoForPlan],
  );

  const processIntent = useCallback(
    (intent: SubscriptionIntent) => {
      switch (intent.type) {
        case 'LOAD_DATA':
          void loadData();
          break;
        case 'BACK_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
        case 'SELECT_PLAN': {
          if (stateRef.current.selectedPlanId === intent.planId) break;
          const current = stateRef.current;
          const rawPromo = current.promoCodeInput.trim();
          const hasAppliedPromo =
            (current.appliedDiscountPercent > 0 || current.promoBonusDays > 0) &&
            rawPromo.length > 0;
          if (hasAppliedPromo) {
            setState((prev) => ({
              ...prev,
              selectedPlanId: intent.planId,
              dynamicDiscountToken: null,
            }));
            void validatePromoForPlan(rawPromo, intent.planId, { silent: true });
          } else {
            promoRequestIdRef.current += 1;
            setState((prev) => ({
              ...prev,
              selectedPlanId: intent.planId,
              appliedDiscountPercent: 0,
              promoBonusDays: 0,
              dynamicDiscountToken: null,
              promoFeedbackMessage: null,
              isPromoError: false,
              isPromoLoading: false,
            }));
          }
          break;
        }
        case 'ON_PROMO_CODE_CHANGED':
          promoRequestIdRef.current += 1;
          setState((prev) => ({
            ...prev,
            promoCodeInput: intent.code,
            appliedDiscountPercent: 0,
            promoBonusDays: 0,
            dynamicDiscountToken: null,
            promoFeedbackMessage: null,
            isPromoError: false,
            isPromoLoading: false,
          }));
          break;
        case 'APPLY_PROMO_CODE':
          void applyPromoCode();
          break;
        case 'CLEAR_PROMO_CODE':
          promoRequestIdRef.current += 1;
          setState((prev) => ({
            ...prev,
            promoCodeInput: '',
            appliedDiscountPercent: 0,
            promoBonusDays: 0,
            dynamicDiscountToken: null,
            promoFeedbackMessage: null,
            isPromoError: false,
            isPromoLoading: false,
          }));
          break;
        case 'PURCHASE_SELECTED_PLAN':
          void purchaseSelectedPlan(intent.planId);
          break;
        case 'DISMISS_SNACKBAR':
          setState((prev) => ({ ...prev, snackbarMessage: null }));
          break;
        case 'SEND_REGISTER_OTP':
          setState((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.sendOtpUseCase.execute(intent.phone).then((res) => {
            if (!isMountedRef.current) return;
            setState((prev) => ({
              ...prev,
              isRegisterLoading: false,
              registerStep: res.ok ? 2 : prev.registerStep,
              registerError: res.ok ? null : res.error.message,
            }));
          });
          break;
        case 'VERIFY_REGISTER_OTP':
          setState((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.verifyOtpUseCase
            .execute(intent.phone, intent.otp)
            .then(async (verifyRes) => {
              if (!isMountedRef.current) return;
              if (!verifyRes.ok) {
                setState((prev) => ({
                  ...prev,
                  isRegisterLoading: false,
                  registerError: verifyRes.error.message,
                }));
                return;
              }

              try {
                await depsRef.current.syncGuestProgressUseCase.execute();
              } catch {
                // Guest progress sync is best-effort; checkout continues regardless.
              }
              if (!isMountedRef.current) return;

              const statusRes = await depsRef.current.checkSubscriptionStatusUseCase.execute();
              if (!isMountedRef.current) return;

              setState((prev) => ({
                ...prev,
                isRegisterLoading: false,
                showRegisterSheet: false,
                registerStep: 1,
                registerError: null,
                currentStatus: statusRes.ok ? statusRes.data : prev.currentStatus,
                snackbarMessage: 'ثبت‌نام با موفقیت انجام شد.',
              }));

              await purchaseSelectedPlan();
            });
          break;
        case 'RESET_REGISTER_STEP':
          setState((prev) => ({
            ...prev,
            registerStep: 1,
            registerError: null,
            isRegisterLoading: false,
          }));
          break;
        case 'DISMISS_REGISTER_SHEET':
          setState((prev) => ({
            ...prev,
            showRegisterSheet: false,
            registerStep: 1,
            registerError: null,
            isRegisterLoading: false,
          }));
          break;
      }
    },
    [applyPromoCode, loadData, purchaseSelectedPlan, validatePromoForPlan],
  );

  return { uiState: state, processIntent };
}
