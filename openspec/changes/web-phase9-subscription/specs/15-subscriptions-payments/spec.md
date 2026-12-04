# Spec Delta: 15-subscriptions-payments (Backend Callback Alignment & React Web Pricing)

## MODIFIED Requirements

### Requirement: ZarinPal Checkout and Market IAP Verification
The server SHALL initiate ZarinPal transactions on `POST /api/v2/subscriptions/direct-checkout`, verify gateway callbacks on `GET /api/v2/subscriptions/payment/callback` (redirecting to `$webappBaseUrl/payment-result?...` with BrowserRouter path routing and query parameters `status`, `payment_status`, `ref_id`, `plan`, `plan_title`, `order_id`, `error`, `market`), handle 100% discount promo checkouts by activating the subscription immediately and returning a clean BrowserRouter `paymentUrl` (`$webappBaseUrl/payment-result?status=success&...`), and verify market purchases on `POST /api/v2/subscriptions/verify-market-purchase`.

#### Scenario: Completing a ZarinPal payment callback
- **WHEN** ZarinPal redirects back to `/api/v2/subscriptions/payment/callback` with valid authority and status
- **THEN** the server verifies the payment, activates the subscription, records any promo redemption, and redirects to `$webappBaseUrl/payment-result?status=success&payment_status=success&ref_id={refId}&plan={sku}&plan_title={encodedTitle}&market=ZARINPAL`

#### Scenario: Cancelling or failing a ZarinPal payment callback
- **WHEN** ZarinPal redirects back with `Status != OK`, missing `Authority`, unknown transaction, or failed verification
- **THEN** the server marks the transaction as `CANCELLED` or `FAILED` and redirects to `$webappBaseUrl/payment-result?status={cancelled|failed}&payment_status={cancelled|failed}&ref_id={authority}&error={reason}&plan={sku}&market=ZARINPAL`

#### Scenario: Completing a 100% discount promo checkout
- **WHEN** an authenticated user posts to `POST /api/v2/subscriptions/direct-checkout` with a 100%-off promo code (`finalPrice == 0`)
- **THEN** the server activates the subscription immediately without invoking ZarinPal and returns `paymentUrl` pointing to `$webappBaseUrl/payment-result?status=success&payment_status=success&ref_id={txId}&plan={sku}&plan_title={encodedTitle}&market=PROMO`

### Requirement: Subscription Screen Layout, Compose Parity, and Frosted GlassCard Design on Web
The client `SubscriptionScreen` (`/subscription`) SHALL follow the Compose `SubscriptionScreen` layout, visual hierarchy, and interaction structure, adapted on React Web so that all 3 plan cards, promo containers, and status banners use the frosted `GlassCard` / `GlassPanel` (Apple Liquid Glass) system—consistent with `home` (`/home`) and `stage-list` (`/stages`)—rendered over a calm theme-aware grain backdrop (`NoiseBg`) with a dynamic bottom ambient gradient glow matching the active plan's accent color.

The screen SHALL render in full RTL (`dir="rtl"`) and include:
1. **Symmetrical Top Header (`ModernSubscriptionHeader`)**: `AppBackButton` at top-right (RTL start, pointing right `>`), centered title `"تعرفه‌های اشتراک"`, and a balanced spacer at top-left.
2. **Active Subscription Banner (Subscribers Only)**: When `currentStatus.isSubscriber` is true, display a translucent emerald glass banner `"✨ اشتراک فعال: پلن {activePlanTitle} · {remainingDays} روز باقیمانده"`.
3. **Collapsible Promo Code Row (`ModernPromoRow`)**:
   - Collapsed state: frosted glass pill `"کد تخفیف دارید؟"` with `"وارد کنید ›"` chip.
   - Expanded state: frosted glass card containing an RTL text input (`"کد تخفیف را وارد کنید"`), `"اعمال"` button, close button, and inline validation/error feedback.
   - Applied state: emerald glass pill `"کد تخفیف اعمال شد ({discountPercent}٪ کسر گردید)"` with a clear/remove (`×`) button that resets the applied promo state.
4. **3-Card Pricing Showcase (`ModernPlanCard`) & Dynamic Colored Bottom Glow**:
   - On mobile viewports (`< 768px`), render a horizontal coverflow/snap slider (`HorizontalPager` parity) with side-card peek, scale/opacity focus transition, and animated pager dots; selecting or swiping a card smoothly transitions the bottom ambient gradient glow to the active card's accent color.
   - On tablet/desktop viewports (`>= 768px` / `>= 1024px`), render a balanced 3-column responsive grid (`max-width: 1080px`) where clicking/focusing a card highlights it and smoothly transitions the bottom ambient glow to that card's accent color, with zero horizontal overflow.
   - Each plan card SHALL use frosted `GlassCard` surfaces (translucent backdrop blur, top specular hairline, accent border & subtle radial glow matching `home` and `stage-list` rather than opaque solid fills), with tier accents matching Compose:
     - **1 Month (`plan-1m` / `<= 30` days)**: Warm Peach/Orange (`#FF7A45`), subtitle `"شروع سریع یادگیری و تقویت مکالمه روزمره"`.
     - **3 Months (`plan-3m` / `<= 90` days, default selected)**: Mint Green (`#22C55E`), subtitle `"مسیر کامل تقویت مهارت گفتاری و روان‌گویی"`.
     - **6 Months (`plan-6m` / `> 90` days)**: Sky Blue (`#0EA5E9`), subtitle `"تسلط جامع و دسترسی نامحدود به تمامی امکانات"`.
   - Each card SHALL contain (matching Compose `ModernPlanCard`):
     - `PlanHeroIcon` (4-petal flower emblem with soft radial glow)
     - Optional plan `badge` pill (e.g., `"محبوب‌ترین"`, `"بهترین ارزش"`)
     - `plan.titleFa` and tier subtitle
     - Ornamental gradient divider with center accent dot
     - Pricing block: strikethrough `originalPriceTomans` + `"{discountPercent}٪ تخفیف"` pill when discounted, bold `finalPriceTomans` + `"تومان"` in Persian digits, and `"معادل ماهانه {monthlyPrice} تومان"` when `durationDays >= 60`
     - Shared 4-item feature checklist (identical across all 3 plans, with zero accent/لهجه evaluation claims):
       - `"دسترسی به تمام مراحل داستانی"`
       - `"تمرین مکالمه صوتی نامحدود با AI"`
       - `"تصحیح در لحظه گرامر و ساختار جملات"`
       - `"پیشنهاد هوشمند جملات حین گفتگو"`
     - Bottom CTA: `"اشتراک فعال ({remainingDays} روز باقی‌مانده)"` badge when `isCurrentActivePlan` is true, otherwise `"خرید {plan.titleFa}"` button (with loading indicator & progress message during checkout).

#### Scenario: Rendering SubscriptionScreen on mobile and desktop in light and dark themes
- **WHEN** a user opens `/subscription` on mobile (`390x844`) or desktop (`1280x900`) in light or dark theme
- **THEN** the screen renders over `NoiseBg` with the active plan's bottom ambient gradient glow (defaulting to `#22C55E` for the 3-month plan), displays 3 frosted `GlassCard` pricing cards matching the Compose hierarchy, updates the glow color smoothly when switching between 1-month, 3-month, and 6-month cards, and produces zero text clipping or horizontal overflow

#### Scenario: Loading plans and avoiding guest 401 requests
- **WHEN** `SubscriptionScreen` mounts
- **THEN** the client fetches `GET /api/v2/subscriptions/plans` (falling back to default 1m/3m/6m plans only if needed on display), and only calls `GET /api/v2/subscriptions/status` when the user is authenticated (never triggering `401` in guest mode)

### Requirement: Guest Checkout Authentication Gate and Direct Web Payment Flow
When an unauthenticated guest taps a plan purchase CTA on `SubscriptionScreen`, the client SHALL open an in-place OTP registration/login bottom sheet (`RegisterBottomSheet` / `SubscriptionRegisterSheet`) and, upon successful OTP verification and guest progress sync, automatically continue `POST /api/v2/subscriptions/direct-checkout` and navigate the browser to `paymentUrl`.

#### Scenario: Guest user purchasing a subscription plan
- **WHEN** an unauthenticated user clicks `"خرید {plan.titleFa}"`
- **THEN** the client opens the OTP sheet (`"ورود یا ثبت‌نام برای خرید اشتراک"`), verifies OTP, syncs guest progress, refreshes subscription status, and automatically initiates `POST /api/v2/subscriptions/direct-checkout` for the selected plan and any applied promo code

#### Scenario: Authenticated user initiating ZarinPal checkout
- **WHEN** an authenticated user clicks `"خرید {plan.titleFa}"`
- **THEN** the client disables duplicate clicks, shows `"در حال ایجاد شناسه پرداخت مستقیم..."`, calls `POST /api/v2/subscriptions/direct-checkout` with `planId` and optional `promoCode`, and navigates to the returned `paymentUrl`

### Requirement: Payment Result Screen (`/payment-result`)
The client SHALL provide a `PaymentResultScreen` (`/payment-result`) using frosted `GlassCard` surfaces over `NoiseBg` and radial success/failure aura, rendering:
- **Success state**: emerald/gold aura, confirmation badge, plan title, copyable tracking code (`refId` / `orderId`), gateway/market label, unlocked features summary, and navigation actions to Home (`/home`) or Profile (`/profile`).
- **Failed / Cancelled state**: rose/amber aura, localized error explanation (`errorMessage` or cancellation text), support contact dialog trigger, retry payment button (`/subscription`), and return to Home (`/home`).
- **Legacy hash compatibility**: If a legacy callback lands on `/app/#payment-result?...`, the router/app entry SHALL normalize and navigate to `/payment-result?...`.

#### Scenario: Displaying payment callback outcome
- **WHEN** the user lands on `/payment-result?status=success&ref_id=123456&plan=plan-3m`
- **THEN** the client renders the frosted-glass success result card with Persian tracking code `۱۲۳۴۵۶`, one-tap clipboard copy feedback, `"اشتراک ۳ ماهه ویژه"`, and working navigation buttons to `/home` and `/profile`
