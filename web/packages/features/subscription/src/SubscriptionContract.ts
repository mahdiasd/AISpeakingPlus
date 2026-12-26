import type {
  MarketType,
  PaymentResultParams,
  SubscriptionPlan,
  SubscriptionStatus,
} from '@aispeaking/domain';

export interface SubscriptionUiState {
  readonly isLoading: boolean;
  readonly plans: readonly SubscriptionPlan[];
  readonly selectedPlanId: string;
  readonly currentStatus: SubscriptionStatus | null;
  readonly market?: MarketType;

  readonly promoCodeInput: string;
  readonly appliedDiscountPercent: number;
  readonly promoBonusDays: number;
  readonly dynamicDiscountToken: string | null;
  readonly promoFeedbackMessage: string | null;
  readonly isPromoError: boolean;
  readonly isPromoLoading: boolean;

  readonly isPurchasing: boolean;
  readonly purchaseProgressMessage: string | null;
  readonly errorMessage: string | null;
  readonly snackbarMessage: string | null;

  readonly showRegisterSheet: boolean;
  readonly isRegisterLoading: boolean;
  readonly registerStep: 1 | 2;
  readonly registerError: string | null;
}

export type SubscriptionIntent =
  | { readonly type: 'LOAD_DATA' }
  | { readonly type: 'BACK_CLICKED' }
  | { readonly type: 'SELECT_PLAN'; readonly planId: string }
  | { readonly type: 'ON_PROMO_CODE_CHANGED'; readonly code: string }
  | { readonly type: 'APPLY_PROMO_CODE' }
  | { readonly type: 'CLEAR_PROMO_CODE' }
  | { readonly type: 'PURCHASE_SELECTED_PLAN'; readonly planId?: string }
  | { readonly type: 'DISMISS_SNACKBAR' }
  | { readonly type: 'SEND_REGISTER_OTP'; readonly phone: string }
  | { readonly type: 'VERIFY_REGISTER_OTP'; readonly phone: string; readonly otp: string }
  | { readonly type: 'RESET_REGISTER_STEP' }
  | { readonly type: 'DISMISS_REGISTER_SHEET' };

export type SubscriptionEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'OPEN_PAYMENT_URL'; readonly url: string }
  | { readonly type: 'NAVIGATE_TO_PAYMENT_RESULT'; readonly params: PaymentResultParams };

export const SUBSCRIPTION_SCREEN_TITLE = 'تعرفه‌های اشتراک';
export const SUBSCRIPTION_REGISTER_TITLE = 'ورود یا ثبت‌نام برای خرید اشتراک';
export const SUBSCRIPTION_REGISTER_SUBTITLE =
  'برای فعال‌سازی اشتراک ویژه، اول شماره موبایلت رو وارد کن تا اشتراک روی حسابت فعال بشه.';
export const SUBSCRIPTION_REGISTER_CONFIRM = 'تایید و ادامه خرید';
