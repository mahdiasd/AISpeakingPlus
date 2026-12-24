# 15-subscriptions-payments Specification

## Purpose
Manages subscription plans, promo code and dynamic discount validation, ZarinPal web checkout with deep-link/route callbacks, in-app market purchase verification, subscription-gated stage access, and the client Subscription (`/subscription`) and Payment Result (`/payment-result`) UI screens.

## Requirements

### Requirement: Subscription Plans and Promo Code Validation
The server SHALL expose available plans on `GET /api/v2/subscriptions/plans` and validate promo codes (computing `finalPriceTomans`, `discountAmountTomans`, `bonusDays`, and optional `dynamicDiscountToken`) on `POST /api/v2/subscriptions/validate-promo`.

#### Scenario: Applying a valid promo code to a plan
- **WHEN** a client posts a valid `promoCode` and `planId` to `/api/v2/subscriptions/validate-promo`
- **THEN** the server returns `ValidatePromoResponseDto` with the discounted final price and bonus days

### Requirement: ZarinPal Checkout and Market IAP Verification
The server SHALL initiate ZarinPal transactions on `POST /api/v2/subscriptions/direct-checkout`, verify gateway callbacks on `GET /api/v2/subscriptions/payment/callback` (redirecting to `PaymentResultRoute`), and verify market purchases on `POST /api/v2/subscriptions/verify-market-purchase`:
- **CafeBazaar (`CAFE_BAZAAR`)**: Plans (`30_day`, `90_day`, `180_day`) are native **Subscriptions (`subs`)**. The Android client MUST use Poolakey `subscribeProduct` and MUST NOT call `consume`. The server MUST verify via `GET /devapi/v2/api/applications/{packageName}/subscriptions/{sku}/purchases/{purchaseToken}/` and accept only when `validUntilTimestampMsec > now`.
- **Myket (`MYKET`)**: Myket officially does not support native `subs` / auto-renewing subscriptions. Renewable plans (`30_day`, `90_day`, `180_day`) MUST be configured as consumable `inapp` products, verified via `GET /api/partners/applications/{packageName}/purchases/products/{sku}/tokens/{purchaseToken}`, and consumed immediately after server verification so users can renew, with expiration managed by the server.

#### Scenario: Completing a ZarinPal payment callback
- **WHEN** ZarinPal redirects back to `/api/v2/subscriptions/payment/callback` with valid authority and status
- **THEN** the server verifies the payment, activates the subscription, and redirects to the app payment-result route

#### Scenario: Verifying a CafeBazaar subscription purchase
- **WHEN** a CafeBazaar client completes `subscribeProduct` for `30_day`, `90_day`, or `180_day`
- **THEN** the server verifies the token against the CafeBazaar subscriptions endpoint (`validUntilTimestampMsec > now`), activates the subscription, and the client does not call `consume`

#### Scenario: Verifying and renewing a Myket consumable subscription plan
- **WHEN** a Myket client completes an `inapp` purchase for `30_day`, `90_day`, or `180_day`
- **THEN** the server verifies the token against the Myket products endpoint, activates/extends the subscription expiration in the backend, and the client calls `consume` so future renewals are allowed

### Requirement: Server-Side Subscription Gating
The server SHALL enforce active subscription status via `SubscriptionGate` (`requireSubscription` / `enforceStageAccess`), returning `401` for unauthenticated users on protected stages, `402 PaymentRequired` when no active subscription exists, and `403` for suspended accounts.

#### Scenario: Accessing a paid stage without an active subscription
- **WHEN** a non-subscriber requests a subscription-gated stage
- **THEN** the server responds with `402 PaymentRequired` and error code `SUBSCRIPTION_REQUIRED`

### Requirement: Subscription Screen Layout, Compose Parity, and Frosted GlassCard Design on Web
The client `SubscriptionScreen` (`/subscription`) SHALL follow the Compose `SubscriptionScreen` layout, visual hierarchy, and interaction structure, adapted on React Web so that all plan cards, promo containers, and banners use the frosted `GlassCard` / `GlassPanel` (Apple Liquid Glass) system—consistent with `home` (`/home`) and `stage-list` (`/stages`)—rendered over a calm theme-aware grain backdrop (`NoiseBg`) with a dynamic bottom ambient glow matching the active plan's accent color.

The screen SHALL render in full RTL (`dir="rtl"`) and include:
1. **Symmetrical Top Header (`ModernSubscriptionHeader`)**: `AppBackButton` at top-right (RTL start, pointing right `>`), centered title `"تعرفه‌های اشتراک"`, and a balanced spacer at top-left.
2. **Active Subscription Banner (Subscribers Only)**: When `currentStatus.isSubscriber` is true, display a translucent emerald glass banner `"✨ اشتراک فعال: پلن {activePlanTitle} · {remainingDays} روز باقیمانده"`.
3. **Collapsible Promo Code Row (`ModernPromoRow`)**:
   - Collapsed state: frosted glass pill `"کد تخفیف دارید؟"` with `"وارد کنید ›"` chip.
   - Expanded state: frosted glass card containing an RTL text input (`"کد تخفیف را وارد کنید"`), `"اعمال"` button, close button, and inline validation/error feedback.
   - Applied state: emerald glass pill `"کد تخفیف اعمال شد ({discountPercent}٪ کسر گردید)"` with a clear/remove (`×`) button.
4. **Plan Cards Showcase (`ModernPlanCard`)**:
   - On mobile viewports, a horizontal coverflow/snap carousel with side-card peek, scale/opacity focus transition, and animated pager dots; on tablet/desktop viewports (`>= 768px` / `>= 1024px`), a balanced multi-column responsive grid (or selectable cards) without horizontal overflow.
   - Each plan card SHALL be rendered as a translucent frosted `GlassCard` (matching `home` and `stage-list` glassmorphism—backdrop blur, subtle specular top border, and tone-tinted glow rather than opaque solid backgrounds), accented by plan tier:
     - **1 Month (`plan-1m` / `<= 30` days)**: Warm Peach/Orange (`#FF7A45`), subtitle `"شروع سریع یادگیری و تقویت مکالمه روزمره"`.
     - **3 Months (`plan-3m` / `<= 90` days, default selected)**: Mint Green (`#22C55E`), subtitle `"مسیر کامل تقویت مهارت گفتاری و روان‌گویی"`.
     - **6 Months (`plan-6m` / `> 90` days)**: Sky Blue (`#0EA5E9`), subtitle `"تسلط جامع و دسترسی نامحدود به تمامی امکانات"`.
   - Each card SHALL contain (matching Compose `ModernPlanCard`):
     - `PlanHeroIcon` (4-petal flower emblem with soft radial glow)
     - Optional plan `badge` pill (e.g., `"محبوب‌ترین"`, `"بهترین ارزش"`)
     - `plan.titleFa` and tier subtitle
     - Ornamental gradient divider with center accent dot
     - Pricing block: strikethrough `originalPriceTomans` + `"{discountPercent}٪ تخفیف"` pill when discounted, bold `finalPriceTomans` + `"تومان"` in Persian digits, and `"معادل ماهانه {monthlyPrice} تومان"` when `durationDays >= 60`
     - Shared 4-item feature checklist (identical across all plans, with zero accent/لهجه evaluation claims):
       - `"دسترسی به تمام مراحل داستانی"`
       - `"تمرین مکالمه صوتی نامحدود با AI"`
       - `"تصحیح در لحظه گرامر و ساختار جملات"`
       - `"پیشنهاد هوشمند جملات حین گفتگو"`
     - Bottom CTA: `"اشتراک فعال ({remainingDays} روز باقی‌مانده)"` badge when `isCurrentActivePlan` is true, otherwise `"خرید {plan.titleFa}"` button (with loading indicator & progress message during checkout).

#### Scenario: Rendering SubscriptionScreen on mobile and desktop in light and dark themes
- **WHEN** a user opens `/subscription` on mobile (`390x844`) or desktop (`1280x900`) in light or dark theme
- **THEN** the screen renders over `NoiseBg` with the active plan's ambient glow, frosted `GlassCard` plan cards matching Compose structure, zero text clipping, and zero horizontal overflow

#### Scenario: Loading plans and avoiding guest 401 requests
- **WHEN** `SubscriptionScreen` mounts
- **THEN** the client fetches `GET /api/v2/subscriptions/plans` (falling back to default 1m/3m/6m plans only if needed on display), and only calls `GET /api/v2/subscriptions/status` when the user is authenticated (never triggering `401` in guest mode)

### Requirement: Guest Checkout Authentication Gate and Direct Web Payment Flow
When an unauthenticated guest taps a plan purchase CTA on `SubscriptionScreen`, the client SHALL open an in-place OTP registration/login bottom sheet (`RegisterBottomSheet`) and, upon successful OTP verification and guest progress sync, automatically continue the direct checkout flow (`POST /api/v2/subscriptions/direct-checkout`) and redirect the user to the ZarinPal `paymentUrl`.

#### Scenario: Guest user purchasing a subscription plan
- **WHEN** an unauthenticated user clicks `"خرید {plan.titleFa}"`
- **THEN** the client opens `RegisterBottomSheet` (`"ورود یا ثبت‌نام برای خرید اشتراک"`), verifies OTP, syncs guest progress, and automatically initiates `POST /api/v2/subscriptions/direct-checkout` for the selected plan and applied promo code

#### Scenario: Authenticated user initiating ZarinPal checkout
- **WHEN** an authenticated user clicks `"خرید {plan.titleFa}"`
- **THEN** the client disables duplicate clicks, shows `"در حال ایجاد شناسه پرداخت مستقیم..."`, calls `POST /api/v2/subscriptions/direct-checkout` with `planId` and optional `promoCode`, and navigates to the returned `paymentUrl`

### Requirement: Payment Result Screen (`/payment-result`)
The client SHALL provide a `PaymentResultScreen` (`/payment-result`) following the Compose Apple Liquid Glass design (with frosted `GlassCard` panels over `NoiseBg` and radial success/failure aura), rendering:
- **Success state**: emerald/gold aura, confirmation icon, plan title, copyable tracking code (`refId` / `orderId`), payment gateway/market label, unlocked features summary, and navigation actions to Home (`/home`) or Profile (`/profile`).
- **Failed / Cancelled state**: rose/amber aura, error explanation (`errorMessage`), support contact trigger, retry payment button (`/subscription`), and return to Home (`/home`).

#### Scenario: Displaying payment callback outcome
- **WHEN** the user lands on `/payment-result` after ZarinPal callback verification
- **THEN** the client renders the success or failure glassmorphic result card with tracking code copy support and appropriate navigation actions
