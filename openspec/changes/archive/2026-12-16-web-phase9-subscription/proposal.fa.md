# پروپوزال (Proposal): فاز ۹ وب — صفحه تعرفه‌های اشتراک و نتیجه پرداخت (`15-subscriptions-payments`)

## چرا این تغییر نیاز است؟ (Why)
کلاینت وب React (`web/apps/client-app`) در حال حاضر برای مسیر `/subscription` یک صفحه جایگزین موقت (`SubscriptionPlaceholderPage`) نمایش می‌دهد و مسیر `/payment-result` را ندارد؛ به همین دلیل کاربران وب نمی‌توانند پلن‌های اشتراک را مشاهده کنند، کد تخفیف بزنند، در حالت مهمان وسط خرید ثبت‌نام کنند یا پرداخت زرین‌پال را تکمیل کنند. این در حالی است که نسخه KMP Compose (`feature/subscription`) تجربه دقیق صفحه ۳ کارتی تعرفه‌ها (پلن‌های ۱، ۳ و ۶ ماهه با نور محیطی پویا در پایین صفحه) را پیاده‌سازی کرده و سرور Ktor (`subscriptionRouting.kt`) نیز اغلب اندپوینت‌های `/api/v2/subscriptions/*` را دارد—با این تفاوت که ریدایرکت‌های بازگشت از زرین‌پال (`/payment/callback`) و کد تخفیف ۱۰۰٪ در سرور هنوز به آدرس‌های قدیمی دارای `#` (`/#payment-result` و `/#subscription`) هدایت می‌شوند، نه مسیرهای `BrowserRouter` اپلیکیشن React (`/app/payment-result`).

## چه چیزهایی تغییر می‌کند؟ (What Changes)
- **هماهنگی بک‌اند (`server/` — Ktor `subscriptionRouting.kt`)**:
  - بررسی و هم‌ترازی اندپوینت‌های `/api/v2/subscriptions/plans`، `/validate-promo`، `/status`، `/direct-checkout` و `/payment/callback` با SPA ری‌اکت (`BrowserRouter` با `basename="/app"`).
  - به‌روزرسانی ریدایرکت‌های `/payment/callback` در زرین‌پال و شاخه کد تخفیف ۱۰۰٪ در `/direct-checkout` به مسیر تمیز `$webappBaseUrl/payment-result?...` همراه با پارامترهای کوئری یکدست (`status`، `payment_status`، `ref_id`، `plan`، `plan_title`، `order_id`، `error`، `market`)، با حفظ سازگاری تست‌ها (`SubscriptionRoutingTest.kt`) و مستندات OpenAPI 3.0.3 (`.describe {}`).
- **لایه Domain (`@aispeaking/domain`)**:
  - توسعه `models/subscription.ts` با مدل‌های `SubscriptionPlan`، `ValidatePromoResult`، `DirectCheckoutResult`، `PaymentResultInfo` و توابع کمکی تشخیص پلن فعال و فرمت قیمت فارسی.
  - توسعه `SubscriptionRepository` و افزودن UseCaseهای `GetSubscriptionPlansUseCase`، `ValidatePromoCodeUseCase` و `CreateDirectCheckoutUseCase`.
- **لایه API Client (`@aispeaking/api`)**:
  - افزودن DTOها، Mapperها و متدهای `SubscriptionApi` برای `GET /api/v2/subscriptions/plans`، `POST /api/v2/subscriptions/validate-promo` و `POST /api/v2/subscriptions/direct-checkout` و پیاده‌سازی آن‌ها در `SubscriptionRepositoryImpl`.
- **سیستم طراحی (`@aispeaking/ui`)**:
  - افزودن و اکسپورت آیکون‌های موردنیاز صفحه اشتراک و نتیجه پرداخت (مانند `CopyIcon` برای کپی کد پیگیری) و پشتیبانی از تون‌های رنگی شیشه‌ای موردنیاز در `GlassCard` (نارنجی/هلویی گرم و سبز نعنایی در کنار تون‌های موجود).
- **پکیج فیچر (`@aispeaking/feature-subscription`)**:
  - پیاده‌سازی یک پکیج عمودی ایزوله با معماری MVI (`SubscriptionContract.ts` و `useSubscriptionController.ts`) شامل:
    1. **`SubscriptionScreen` (`/subscription`)**: وفادار به چیدمان و سلسله‌مراتب `SubscriptionScreen` + `ModernPlanCard` + `ModernPromoRow` + `ModernSubscriptionHeader` در Compose، اما پیاده‌سازی‌شده در وب با سیستم کارت‌های شیشه‌ای مات (`GlassCard` / `GlassPanel` روی `NoiseBg` مشابه صفحات `home` و `stage-list`) همراه با نور محیطی پویا در پایین صفحه متناسب با رنگ کارت فعال (`#FF7A45` برای ۱ ماهه، `#22C55E` برای ۳ ماهه، `#0EA5E9` برای ۶ ماهه).
    2. **شیت ثبت‌نام درون‌صفحه‌ای کاربر مهمان (`SubscriptionRegisterSheet`)**: باز شدن خودکار هنگام کلیک کاربر مهمان روی دکمه خرید و ادامه خودکار فرآیند پرداخت پس از تایید کد OTP و همگام‌سازی پیشرفت مهمان.
    3. **`PaymentResultScreen` (`/payment-result`)**: نمایش حالت‌های موفق و ناموفق/لغو با کارت‌های شیشه‌ای مات، هاله رنگی، کد پیگیری قابل کپی، جزئیات پلن و درگاه، پنجره پشتیبانی و دکمه‌های بازگشت به خانه/پروفایل/تلاش مجدد.
- **اتصال در اپلیکیشن کلاینت (`@aispeaking/client-app`)**:
  - ثبت UseCaseهای جدید در `src/di/container.ts`، افزودن روت‌های تنبل `SubscriptionRoute.tsx` و `PaymentResultRoute.tsx` در `src/App.tsx`، جایگزینی `SubscriptionPlaceholderPage`، و نرمال‌سازی ریدایرکت‌های قدیمی `#payment-result`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
<!-- ندارد — قابلیت موجود 15-subscriptions-payments را در سرور و کلاینت وب پیاده‌سازی و هم‌تراز می‌کند. -->

### قابلیت‌های تغییریافته (Modified Capabilities)
- `15-subscriptions-payments`: هم‌ترازی ریدایرکت بازگشت پرداخت Ktor با مسیر `BrowserRouter` (`/payment-result`) و تعریف مشخصات صفحه ۳ کارتی `SubscriptionScreen` (`/subscription`)، کد تخفیف، دروازه ورود OTP مهمان و `PaymentResultScreen` (`/payment-result`) در وب React با کارت‌های شیشه‌ای `GlassCard` مشابه `home` و `stage-list`.

## دامنه تاثیر (Impact)
- **سرور (`server/`)**: فایل‌های `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt` و `server/src/test/kotlin/ir/speaking/feature/subscription/SubscriptionRoutingTest.kt`.
- **پکیج جدید وب**: `web/packages/features/subscription` (`@aispeaking/feature-subscription`).
- **پکیج‌های به‌روزرسانی‌شده وب**: `web/packages/domain`، `web/packages/api-client`، `web/packages/design-system`، `web/apps/client-app`.
- **بدون تغییر** در UI نسخه اندروید/KMP Compose (`feature/subscription`) یا سایر پکیج‌های فیچر.
