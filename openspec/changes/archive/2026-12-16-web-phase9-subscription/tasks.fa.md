# چک‌لیست اجرا (Tasks): فاز ۹ وب — صفحه تعرفه‌های اشتراک و نتیجه پرداخت (`15-subscriptions-payments`)

## ۱. هم‌ترازی بک‌اند (`server/`)

- [ ] 1.1 به‌روزرسانی `GET /api/v2/subscriptions/payment/callback` و شاخه کد تخفیف ۱۰۰٪ در `POST /api/v2/subscriptions/direct-checkout` درون `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt` تا ریدایرکت‌ها به مسیر `$webappBaseUrl/payment-result?...` (فرمت `BrowserRouter`) با پارامترهای `status`، `payment_status`، `ref_id`، `plan`، `plan_title`، `error` و `market` انجام شود (با حفظ بلوک‌های OpenAPI 3.0.3 `.describe {}`).
- [ ] 1.2 افزودن و به‌روزرسانی تست‌ها در `server/src/test/kotlin/ir/speaking/feature/subscription/SubscriptionRoutingTest.kt` برای پوشش `/plans`، `/validate-promo`، `/direct-checkout` (از جمله تخفیف ۱۰۰٪) و آدرس ریدایرکت `/payment/callback`؛ اجرای `./gradlew :server:test --tests "ir.speaking.feature.subscription.*"`.

## ۲. لایه Domain (`@aispeaking/domain`)

- [ ] 2.1 توسعه `web/packages/domain/src/models/subscription.ts` با مدل‌های `SubscriptionPlan`، `ValidatePromoResult`، `DirectCheckoutResult`، `PaymentResultParams`، پلن‌های پیش‌فرض جایگزین (`1m` / `3m` / `6m`)، تشخیص پلن فعال و محاسبه قیمت با تخفیف و معادل ماهانه.
- [ ] 2.2 توسعه `web/packages/domain/src/repositories/subscriptionRepository.ts` و `web/packages/domain/src/usecases/subscriptionUseCases.ts` با `GetSubscriptionPlansUseCase`، `ValidatePromoCodeUseCase` و `CreateDirectCheckoutUseCase` و تایید تست‌های واحد `@aispeaking/domain`.

## ۳. لایه API Client (`@aispeaking/api`)

- [ ] 3.1 تکمیل `subscriptionDto.ts`، `subscriptionMapper.ts` و `subscriptionApi.ts` برای `GET /api/v2/subscriptions/plans`، `POST /api/v2/subscriptions/validate-promo` و `POST /api/v2/subscriptions/direct-checkout`.
- [ ] 3.2 پیاده‌سازی متدهای جدید در `SubscriptionRepositoryImpl` و نوشتن تست‌های واحد برای بررسی بدنه درخواست، نگاشت پاسخ و مدیریت خطا.

## ۴. سیستم طراحی (`@aispeaking/ui`)

- [ ] 4.1 افزودن تون‌های رنگی `'peach'` (`#FF7A45`) و `'emerald'` (`#22C55E`) به `GlassCard` و `tokens.css` تا کارت‌های ۱، ۳ و ۶ ماهه با ظاهر شیشه‌ای مات هم‌تراز با `home` و `stage-list` نمایش داده شوند.
- [ ] 4.2 افزودن و اکسپورت `CopyIcon` (و آیکون‌های لازم دیگر برای کد تخفیف و صفحه نتیجه پرداخت) در `Icons.tsx` و `src/index.ts`؛ تایید `typecheck` و تست‌های `@aispeaking/ui`.

## ۵. پکیج فیچر (`@aispeaking/feature-subscription`)

- [ ] 5.1 راه‌اندازی ساختار اولیه `web/packages/features/subscription` (`package.json`، `tsconfig.json`، `vitest.config.ts`، `src/testSetup.ts`، `src/index.ts`) با وابستگی صرف به `@aispeaking/domain` و `@aispeaking/ui` (بدون ایمپورت بین فیچرها).
- [ ] 5.2 پیاده‌سازی `SubscriptionContract.ts` و `useSubscriptionController.ts` (دریافت پلن‌ها، دریافت وضعیت اشتراک فقط در صورت لاگین بودن برای جلوگیری از `401`، انتخاب پلن، اعمال/حذف کد تخفیف، شیت OTP مهمان با همگام‌سازی پیشرفت و ادامه خودکار خرید، و اتصال به زرین‌پال).
- [ ] 5.3 پیاده‌سازی کامپوننت‌های UI مطابق با Compose روی بستر شیشه‌ای `GlassCard` / `GlassPanel` و `NoiseBg` همراه با نور محیطی پویا:
  - `ModernSubscriptionHeader` (هدر متقارن RTL با دکمه بازگشت در بالا-راست)
  - بنر شیشه‌ای سبز اشتراک فعال برای مشترکین
  - `ModernPromoRow` (قرص بسته، کارت ورودی شیشه‌ای باز، قرص تخفیف اعمال‌شده با دکمه حذف)
  - `PlanHeroIcon` (گل ۴ پر با هاله نرم)
  - `ModernPlanCard` (نشان پلن، عنوان، زیرعنوان، جداکننده نقطه‌دار، قیمت خط‌خورده و نهایی با اعداد فارسی، معادل ماهانه، ۴ ویژگی یکسان بدون اشاره به لهجه، نشان اشتراک فعال یا دکمه خرید)
  - اسلایدر افقی موبایل با دکمه‌های نقطه‌ای + گرید ۳ ستونه دسکتاپ که هر دو رنگ نور محیطی پایین صفحه (`#FF7A45` / `#22C55E` / `#0EA5E9`) را به‌نرمی تغییر دهند
  - `SubscriptionRegisterSheet` برای ثبت‌نام/ورود مهمان در لحظه خرید
- [ ] 5.4 پیاده‌سازی `PaymentResultScreen.tsx` برای مسیر `/payment-result` با کارت‌های شیشه‌ای حالت موفق (هاله سبز/طلایی، کپی کد پیگیری، جزئیات پلن و درگاه، دکمه‌های خانه و پروفایل) و حالت ناموفق/لغو (هاله رز، پیام خطا، پنجره پشتیبانی `SupportDialog`، دکمه‌های تلاش مجدد و خانه).
- [ ] 5.5 نوشتن و اجرای تست‌های واحد و کامپوننت (`SubscriptionContract.test.ts`، `useSubscriptionController.test.ts`، `SubscriptionScreen.test.tsx`، `PaymentResultScreen.test.tsx`).

## ۶. اتصال در کلاینت وب (`@aispeaking/client-app`)

- [ ] 6.1 افزودن `@aispeaking/feature-subscription` به `web/apps/client-app/package.json` و سیم‌کشی UseCaseها در `src/di/container.ts`.
- [ ] 6.2 ساخت روت‌های تنبل `SubscriptionRoute.tsx` و `PaymentResultRoute.tsx`، جایگزینی `SubscriptionPlaceholderPage` در `/subscription`، ثبت `/payment-result` در `src/App.tsx` و نرمال‌سازی آدرس‌های قدیمی `#payment-result`.

## ۷. یکپارچه‌سازی و تست مرورگر (Integration & Browser Verification)

- [ ] 7.1 اجرای `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` بدون هیچ خطا.
- [ ] 7.2 بررسی `/app/subscription` و `/app/payment-result` با Playwright در کروم روی سایز دسکتاپ (`1280x900`) و موبایل (`390x844`) در هر دو تم روشن و تاریک: حالت مهمان (صفر خطای `401`)، تغییر نور رنگی پایین هنگام جابه‌جایی بین هر ۳ کارت شیشه‌ای، باز/بسته/اعمال/حذف کد تخفیف، باز شدن شیت OTP مهمان، حالت موفق و ناموفق نتیجه پرداخت، و صفر خطای `console.error` / `pageerror`.

## گام‌های بعدی OpenSpec
- پس از بررسی اسناد، پیاده‌سازی با `openspec-apply-change` آغاز می‌شود.
- پس از اتمام پیاده‌سازی و پاس شدن تست‌ها، با `openspec-archive-change` این تغییر در اسناد اصلی آرشیو می‌شود.
