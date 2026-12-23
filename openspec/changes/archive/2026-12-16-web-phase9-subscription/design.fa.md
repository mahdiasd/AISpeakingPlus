# طراحی فنی (Design): فاز ۹ وب — صفحه تعرفه‌های اشتراک و نتیجه پرداخت (`15-subscriptions-payments`)

## زمینه (Context)
برای انگیزه تغییر به [proposal.md](./proposal.md) (یا [proposal.fa.md](./proposal.fa.md)) مراجعه کنید.
در نسخه KMP Compose (`feature/subscription/`)، کامپوننت‌های `SubscriptionScreen`، `ModernPlanCard`، `ModernPromoRow`، `ModernSubscriptionHeader`، `PlanHeroIcon` و `PaymentResultScreen` تجربه کامل صفحه ۳ کارتی اشتراک و نتیجه پرداخت زرین‌پال را تعریف کرده‌اند. در سرور Ktor (`server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt`)، مسیرهای `/plans`، `/validate-promo`، `/status`، `/direct-checkout` و `/payment/callback` از قبل وجود دارند، ولی `/payment/callback` و کد تخفیف ۱۰۰٪ هنوز به آدرس‌های قدیمی دارای هش (`$webappBaseUrl/#payment-result?...` و `/#subscription?...`) ریدایرکت می‌کنند که با `BrowserRouter` در React هماهنگ نیست. در فرانت‌اند وب (`web/`) نیز فعلاً فقط `getSubscriptionStatus()` پیاده‌سازی شده و `/subscription` یک صفحه موقت دارد.

## اهداف و خارج از محدوده (Goals / Non-Goals)

**اهداف (Goals):**
- تطابق کامل عملکردی با `SubscriptionScreen` و `PaymentResultScreen` در Compose درون پکیج `@aispeaking/feature-subscription`.
- حفظ ساختار و سلسله‌مراتب دقیق Compose (۳ کارت: ۱ ماهه `#FF7A45`، ۳ ماهه `#22C55E`، ۶ ماهه `#0EA5E9`؛ آیکون گل ۴ پر `PlanHeroIcon`؛ جداکننده نقطه‌دار؛ قیمت خط‌خورده و معادل ماهانه؛ ۴ ویژگی یکسان بدون ادعای لهجه؛ ردیف باز/بسته‌شونده `ModernPromoRow`؛ نور محیطی رنگی پایین صفحه هماهنگ با کارت فعال)، ضمن استفاده از کارت‌های شیشه‌ای مات `GlassCard` / `GlassPanel` روی `NoiseBg` (مشابه صفحات `home` و `stage-list`).
- هماهنگ‌سازی ریدایرکت‌های `/payment/callback` و کد تخفیف ۱۰۰٪ در Ktor با مسیرهای `BrowserRouter` (`/payment-result?...`) و به‌روزرسانی `SubscriptionRoutingTest.kt`.
- پشتیبانی از اسلایدر افقی coverflow/snap با نقاط وضعیت در موبایل و گرید ۳ ستونه در دسکتاپ که هر دو رنگ نور محیطی پایین صفحه را به‌نرمی تغییر دهند.
- جلوگیری از خطای `401` در حالت مهمان و پیاده‌سازی شیت OTP در لحظه خرید بدون خروج از صفحه.

**خارج از محدوده (Non-Goals):**
- پیاده‌سازی پرداخت درون‌برنامه‌ای کافه‌بازار یا مایکت در وب (نسخه وب فقط از `DIRECT_WEB` / زرین‌پال استفاده می‌کند).
- تغییر در کد UI نسخه اندروید/KMP Compose (`feature/subscription`).
- ایمپورت مستقیم کامپوننت بین پکیج‌های فیچر (مثلاً ایمپورت `RegisterBottomSheet` از `@aispeaking/feature-home`).

## تصمیمات فنی (Decisions)

### ۱. هم‌ترازی ریدایرکت سرور (`subscriptionRouting.kt`)
- **تصمیم**: ریدایرکت در `GET /api/v2/subscriptions/payment/callback` و شاخه کد تخفیف ۱۰۰٪ در `POST /api/v2/subscriptions/direct-checkout` به `$webappBaseUrl/payment-result?...` (بدون `#`) تغییر یابد و `plan_title` هم در کنار `status`، `payment_status`، `ref_id`، `plan`، `error` و `market` ارسال شود. همچنین در `App.tsx` کلاینت وب یک تبدیل سبک برای `#payment-result?...` اضافه شود تا لینک‌های کش‌شده قدیمی هم درست باز شوند.
- **دلیل**: `client-app` از `BrowserRouter` (`basename="/app"`) استفاده می‌کند. ریدایرکت با `#` از مسیریابی `BrowserRouter` رد می‌شود و به `/` می‌افتد، ولی مسیر مستقیم به‌درستی توسط Nginx و `BrowserRouter` هندل می‌شود.
- **گزینه‌های جایگزین بررسی‌شده**: تغییر `client-app` به `HashRouter` (رد شد چون آدرس‌های تمیز کل اپ را خراب می‌کرد) یا هندل فقط سمت کلاینت (رد شد چون پرش اضافه روی صفحه اسپلش ایجاد می‌کرد).

### ۲. کارت‌های شیشه‌ای مات در مقابل پس‌زمینه کدر Compose
- **تصمیم**: `ModernPlanCard` در وب با `GlassCard` پکیج `@aispeaking/ui` ساخته شود (سطح نیمه‌شفاف با `backdrop-filter: blur`، خط براق بالایی، حاشیه رنگی و درخشش ملایم داخلی روی `NoiseBg`) و نور محیطی پایین صفحه (`linear-gradient(to top, ...)`) به‌عنوان لایه پس‌زمینه با انیمیشن تغییر رنگ نرم (`400ms`) زیر اسلایدر/گرید قرار گیرد.
- **دلیل**: دقیقاً طبق خواسته شما برای هماهنگی بصری با صفحات `home` و `stage-list` و هم‌زمان حفظ امضای طراحی صفحه قیمت Compose (اسلایدر با نور رنگی پایین).
- **گزینه‌های جایگزین بررسی‌شده**: کپی کردن پس‌زمینه تقریباً کدر Compose (`96%–98%` opacity) — به‌دلیل ترجیح کارت شیشه‌ای رد شد.

### ۳. پشتیبانی تون رنگی در `GlassCard` (`@aispeaking/ui`)
- **تصمیم**: افزودن تون‌های `'peach'` (`#FF7A45` برای پلن ۱ ماهه) و `'emerald'` (`#22C55E` برای پلن ۳ ماهه) به `GlassCardTone` در کنار `'sky'` (`#0EA5E9` برای پلن ۶ ماهه) تا هر ۳ کارت بدون تکرار CSS و با خوانایی استاندارد تم روشن/تاریک رندر شوند.

### ۴. اسلایدر موبایل + گرید ۳ ستونه دسکتاپ
- **تصمیم**:
  - در عرض `< 768px` (موبایل): کاروسل افقی با `scroll-snap-type: x mandatory` (راست‌به‌چپ)، فضای کناری برای دیده شدن بخشی از کارت‌های مجاور، تشخیص کارت وسط با `IntersectionObserver`/اسکرول برای تغییر مقیاس، نقاط وضعیت و نور رنگی پایین صفحه.
  - در عرض `>= 768px` (تبلت/دسکتاپ): گرید ۳ ستونه (`max-width: 1080px`) با انتخاب پیش‌فرض روی پلن ۳ ماهه و تغییر آنی نور رنگی پایین صفحه و هایلایت با کلیک روی هر کارت.
- **دلیل**: بدون نیاز به کتابخانه سنگین خارجی، پرفورمنس ۶۰ فریم اسکرول بومی موبایل را حفظ می‌کند و در دسکتاپ هم تمام ۳ پلن یک‌جا قابل مقایسه هستند.

### ۵. ایزوله‌سازی شیت ثبت‌نام مهمان
- **تصمیم**: ساخت `SubscriptionRegisterSheet` داخل خود `@aispeaking/feature-subscription` با استفاده از `GameSheet`، `GameTextField` و `GameButton` از `@aispeaking/ui` و UseCaseهای `@aispeaking/domain`.
- **دلیل**: رعایت کامل قانون معماری در `AGENTS.md` مبنی بر ممنوعیت ایمپورت بین پکیج‌های فیچر.

### ۶. مدیریت و پاک کردن کد تخفیف
- **تصمیم**: کلیک روی دکمه حذف (`×`) در قرص کد تخفیف اعمال‌شده، وضعیت تخفیف را به‌صورت محلی پاک کند (بدون ارسال درخواست خالی به سرور و گرفتن خطای ۴۰۰)، و هنگام تغییر پلن انتخابی در صورت وجود کد تخفیف اعمال‌شده، قیمت نهایی به‌درستی محاسبه یا بازاعتبارسنجی شود.

## ریسک‌ها و مصالحه‌ها (Risks / Trade-offs)
- **از دست رفتن State در حافظه هنگام رفتن به درگاه زرین‌پال و برگشت** ← راه‌حل: تمام اطلاعات لازم در پارامترهای URL بازگشتی از `/payment/callback` قرار می‌گیرند و `PaymentResultScreen` آن‌ها را از `useSearchParams()` می‌خواند، بنابراین با رفرش صفحه هم صحیح کار می‌کند.
- **ارسال `401` در حالت مهمان** ← راه‌حل: قبل از فراخوانی `GET /api/v2/subscriptions/status` وجود توکن از `authRepository.getToken()` بررسی می‌شود.
- **سنگینی `backdrop-filter` در موبایل** ← راه‌حل: محدود کردن بلور به ۳ کارت و نوار بالا/کد تخفیف، انیمیشن فقط روی `transform` و `opacity` و احترام به `prefers-reduced-motion`.
