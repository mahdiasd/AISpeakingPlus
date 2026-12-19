export interface SubscriptionStatus {
  readonly isSubscriber: boolean;
  readonly planType?: string | null;
  readonly expiresAt?: string | null;
  readonly remainingDays: number;
}

/** A purchasable subscription plan tier returned by `GET /api/v2/subscriptions/plans`. */
export interface SubscriptionPlan {
  readonly id: string;
  readonly type: string;
  readonly titleFa: string;
  readonly durationDays: number;
  readonly priceTomans: number;
  readonly discountPercent: number;
  readonly originalPriceTomans: number | null;
  readonly badge: string | null;
}

/** Result of `POST /api/v2/subscriptions/validate-promo`. */
export interface ValidatePromoResult {
  readonly promoCode: string;
  readonly discountPercent: number;
  readonly discountType: string;
  readonly discountAmountTomans: number;
  readonly originalPriceTomans: number | null;
  readonly finalPriceTomans: number | null;
  readonly dynamicDiscountToken: string | null;
  readonly bonusDays: number;
  readonly userMessage: string | null;
  readonly message: string;
}

export type MarketType = 'DIRECT_WEB' | 'CAFE_BAZAAR' | 'MYKET';

/** Request payload for `POST /api/v2/subscriptions/verify-market-purchase`. */
export interface VerifyMarketPurchaseInput {
  readonly market: Exclude<MarketType, 'DIRECT_WEB'>;
  readonly planId: string;
  readonly sku: string;
  readonly purchaseToken: string;
  readonly orderId?: string | null;
  readonly developerPayload?: string | null;
  readonly promoCode?: string | null;
}

/** Response data from `POST /api/v2/subscriptions/verify-market-purchase`. */
export interface VerifyMarketPurchaseResult {
  readonly isSubscriber: boolean;
  readonly planType: string;
  readonly expiresAt: string;
  readonly remainingDays: number;
  readonly transactionId: string;
}

/** Result of `POST /api/v2/subscriptions/direct-checkout`. */
export interface DirectCheckoutResult {
  readonly paymentUrl: string;
  readonly transactionId: string;
  readonly amountTomans: number;
}

export type PaymentResultStatus = 'success' | 'failed' | 'cancelled';

/** Query parameters carried on the `/payment-result` route by the server callback redirect. */
export interface PaymentResultParams {
  readonly status: PaymentResultStatus;
  readonly paymentStatus: string | null;
  readonly refId: string | null;
  readonly orderId: string | null;
  readonly plan: string | null;
  readonly planTitle: string | null;
  readonly error: string | null;
  readonly market: string | null;
}

export const PLAN_ACCENT_PEACH = '#FF7A45';
export const PLAN_ACCENT_EMERALD = '#22C55E';
export const PLAN_ACCENT_SKY = '#0EA5E9';

export const SUBSCRIPTION_PLAN_FEATURES = [
  'دسترسی به تمام مراحل داستانی',
  'تمرین مکالمه صوتی نامحدود با AI',
  'تصحیح در لحظه گرامر و ساختار جملات',
  'پیشنهاد هوشمند جملات حین گفتگو',
] as const;

/** Offline/error-safe fallback plans mirroring the Compose default 1m/3m/6m showcase. */
export const DEFAULT_SUBSCRIPTION_PLANS: readonly SubscriptionPlan[] = [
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

/** The default plan id selected on first render (3-month plan, matching Compose). */
export const DEFAULT_SELECTED_PLAN_ID = 'plan-3m';

/** Resolves the tier accent color for a plan (`#FF7A45` / `#22C55E` / `#0EA5E9`). */
export function resolvePlanAccentColor(plan: SubscriptionPlan): string {
  if (plan.durationDays <= 30 || plan.id.includes('1m')) return PLAN_ACCENT_PEACH;
  if (plan.durationDays <= 90 || plan.id.includes('3m')) return PLAN_ACCENT_EMERALD;
  return PLAN_ACCENT_SKY;
}

/** Resolves the tier marketing subtitle for a plan (identical structure, zero accent claims). */
export function resolvePlanSubtitle(plan: SubscriptionPlan): string {
  if (plan.durationDays <= 30 || plan.id.includes('1m')) {
    return 'شروع سریع یادگیری و تقویت مکالمه روزمره';
  }
  if (plan.durationDays <= 90 || plan.id.includes('3m')) {
    return 'مسیر کامل تقویت مهارت گفتاری و روان‌گویی';
  }
  return 'تسلط جامع و دسترسی نامحدود به تمامی امکانات';
}

/** Applies a promo `discountPercent` to a plan price with 0% guarded. */
export function calculateDiscountedPrice(
  plan: SubscriptionPlan,
  discountPercent: number,
): number {
  if (discountPercent <= 0) return plan.priceTomans;
  const factor = Math.max(0, 100 - discountPercent);
  return Math.floor((plan.priceTomans * factor) / 100);
}

/** Monthly-equivalent price for plans of 60+ days, otherwise `null`. */
export function calculateMonthlyEquivalent(
  plan: SubscriptionPlan,
  finalPriceTomans: number,
): number | null {
  if (plan.durationDays < 60) return null;
  const months = Math.max(1, Math.floor(plan.durationDays / 30));
  return Math.floor(finalPriceTomans / months);
}

/** Discount percent to advertise (promo-aware) or 0 when no discount applies. */
export function resolveDiscountPercent(
  plan: SubscriptionPlan,
  finalPriceTomans: number,
): number {
  const baseOriginal = plan.originalPriceTomans;
  const hasPromoDiscount = finalPriceTomans < plan.priceTomans;
  if (hasPromoDiscount && baseOriginal !== null && baseOriginal > 0) {
    return Math.round(((baseOriginal - finalPriceTomans) * 100) / baseOriginal);
  }
  if (plan.discountPercent > 0) return plan.discountPercent;
  if (baseOriginal !== null && baseOriginal > finalPriceTomans && baseOriginal > 0) {
    return Math.round(((baseOriginal - finalPriceTomans) * 100) / baseOriginal);
  }
  return 0;
}

/** True when the current status' plan type/id corresponds to the given plan. */
export function isPlanCurrentlyActive(
  status: SubscriptionStatus | null | undefined,
  plan: SubscriptionPlan,
): boolean {
  if (status?.isSubscriber !== true) return false;
  const st = status.planType?.toUpperCase().trim() ?? '';
  if (st.length === 0) return false;
  if (plan.type.toUpperCase() === st || plan.id.toUpperCase() === st) return true;
  const digits = ['1', '3', '6'] as const;
  for (const d of digits) {
    if (st.includes(d) && (plan.type.includes(d) || plan.id.includes(d))) return true;
  }
  return false;
}

/** Resolves the display title of the subscriber's currently active plan. */
export function resolveActivePlanTitle(
  plans: readonly SubscriptionPlan[],
  status: SubscriptionStatus | null | undefined,
): string {
  const match = plans.find((plan) => isPlanCurrentlyActive(status, plan));
  return match?.titleFa ?? 'ویژه';
}

/** Groups thousands and converts digits to Persian numerals (matches Compose `formatToPersian`). */
export function formatTomansFa(value: number): string {
  const grouped = Math.trunc(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const signed = value < 0 ? `-${grouped}` : grouped;
  return signed.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)] ?? digit);
}

/** Human-readable Persian gateway/market label for the payment result screen. */
export function resolveMarketLabel(market: string | null | undefined): string {
  const value = market?.toUpperCase() ?? '';
  if (value.includes('BAZAAR')) return 'کافه بازار';
  if (value.includes('MYKET')) return 'مایکت';
  if (value.includes('PROMO')) return 'کد تخفیف ۱۰۰٪';
  return 'درگاه مستقیم شاپرک / زرین‌پال';
}

/** Coerces an arbitrary `status` query value into a `PaymentResultStatus`. */
export function resolvePaymentResultStatus(raw: string | null | undefined): PaymentResultStatus {
  const value = raw?.toLowerCase() ?? '';
  if (value === 'success') return 'success';
  if (value === 'cancelled' || value === 'canceled') return 'cancelled';
  return 'failed';
}

/** Persian messages for the known backend / gateway payment error codes. */
const PAYMENT_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  verification_failed: 'تایید تراکنش توسط درگاه پرداخت انجام نشد.',
  cancelled_by_user: 'پرداخت توسط شما لغو شد.',
  missing_authority: 'اطلاعات تراکنش ناقص است و امکان تایید پرداخت وجود ندارد.',
  tx_not_found: 'تراکنش مورد نظر در سیستم یافت نشد.',
  payment_failed: 'تراکنش پرداخت ناموفق بود و تکمیل نشد.',
  gateway_error: 'خطا در ارتباط با درگاه پرداخت. لطفاً دوباره تلاش کنید.',
  gateway_unavailable: 'درگاه پرداخت در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.',
  invalid_amount: 'مبلغ تراکنش نامعتبر است.',
  already_verified: 'این تراکنش قبلاً تایید شده است.',
  session_expired: 'نشست پرداخت شما منقضی شده است. لطفاً دوباره تلاش کنید.',
  timeout: 'زمان پاسخ درگاه پرداخت به پایان رسید. لطفاً دوباره تلاش کنید.',
};

const DEFAULT_PAYMENT_FAILURE_MESSAGE =
  'فرآیند پرداخت تکمیل نشد یا توسط شما لغو گردید. در صورتی که مبلغی از حساب شما کسر شده است، طبق ضوابط بانکی حداکثر تا ۷۲ ساعت آینده خودکار برگشت داده خواهد شد.';

const DEFAULT_PAYMENT_CANCELLED_MESSAGE =
  'پرداخت توسط شما لغو شد. اگر مبلغی از حساب شما کسر شده است، طبق ضوابط بانکی حداکثر تا ۷۲ ساعت آینده خودکار برگشت داده خواهد شد.';

/** True when the string already contains Persian/Arabic-script characters (already localized). */
function containsPersianText(value: string): boolean {
  return /[\u0600-\u06FF]/.test(value);
}

/** Normalizes a raw backend error token into a lookup key (`Verification Failed` → `verification_failed`). */
function normalizePaymentErrorCode(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

/**
 * Maps a raw backend / gateway payment error code (e.g. `verification_failed`, `cancelled_by_user`)
 * to a clear Persian message, while preserving any already-localized Persian error text verbatim.
 * Falls back to a status-appropriate generic message when no mapping applies.
 */
export function resolvePaymentErrorMessage(
  error: string | null | undefined,
  status: PaymentResultStatus,
): string {
  const raw = error?.trim() ?? '';
  if (raw.length > 0) {
    if (containsPersianText(raw)) return raw;
    const mapped = PAYMENT_ERROR_MESSAGES[normalizePaymentErrorCode(raw)];
    if (mapped) return mapped;
  }
  return status === 'cancelled' ? DEFAULT_PAYMENT_CANCELLED_MESSAGE : DEFAULT_PAYMENT_FAILURE_MESSAGE;
}
