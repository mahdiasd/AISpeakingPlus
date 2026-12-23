# طراحی فنی: فاز ۱۰ وب — صفحه آزمون تعیین سطح انگلیسی (`12-placement-test`)

## زمینه (Context)
برای انگیزه و دامنه تغییرات به [proposal.fa.md](./proposal.fa.md) مراجعه کنید.
در نسخه KMP Compose (`feature/profile/placement/`)، کامپوننت‌های `PlacementTestScreen`، `PlacementTestViewModel`، `PlacementProgressBar`، `QuestionSlideCard`، `OptionSelectableCard`، `PlacementExitConfirmDialog`، `PlacementEarlyFinishDialog`، `PlacementResultView` و `QuestionReviewDialog` تجربه کامل آزمون ۲۰ سوالی تعیین سطح را پیاده‌سازی کرده‌اند. در سمت سرور (`placementRouting.kt`)، دو اندپوینت `GET /api/v2/placement/questions` و `POST /api/v2/placement/evaluate` با احراز هویت اختیاری (`optional = true`) آماده هستند و هم کاربران مهمان و هم کاربران لاگین‌شده (همراه با به‌روزرسانی `UserTable.languageLevel`) را پشتیبانی می‌کنند. در وب React، پکیج `@aispeaking/feature-profile` هم‌اکنون کارت `PlacementTestCard` و دیالوگ `PlacementTestIntroDialog` را دارد که کاربر را به `/placement-test` هدایت می‌کنند، اما این مسیر فعلاً `PlacementTestPlaceholderPage` را نمایش می‌دهد.

## اهداف و غیرهدف‌ها (Goals / Non-Goals)

**اهداف:**
- تطابق کامل با صفحه `PlacementTestScreen` در Compose در قالب پکیج ایزوله `@aispeaking/feature-placement` با معماری MVI (`PlacementTestContract.ts` و `usePlacementTestController.ts`).
- استفاده از کامپوننت‌های سیستم طراحی `@aispeaking/ui` (`GlassCard`، `GlassPanel`، `NoiseBg`، `AppBackButton`، `GameButton`، `GameModal`، `ScreenLoadingState`، `ScreenErrorState`) با پشتیبانی کامل از تم روشن و تاریک، موبایل (`100dvh` و `safe-area-inset`) و کاهش حرکت (`prefers-reduced-motion`).
- ایزوله‌سازی کامل متون انگلیسی سوالات و گزینه‌ها (`dir="ltr"` و `unicode-bidi: isolate`) در دل رابط کاربری راست‌به‌چپ فارسی.
- پشتیبانی یکپارچه از حالت مهمان و کاربر لاگین‌شده بدون خطای `401`.

**غیرهدف‌ها:**
- تغییر در کد بک‌اند Ktor (`placementRouting.kt` و `PlacementEvaluationService.kt`).
- تغییر در کدهای Compose (`feature/profile/placement`).
- ایمپورت مستقیم بین پکیج‌های `@aispeaking/feature-*`.

## تصمیمات فنی (Decisions)

### ۱. پکیج فیچر ایزوله (`@aispeaking/feature-placement`)
- **تصمیم**: ساخت پکیج `web/packages/features/placement` (`@aispeaking/feature-placement`) که فقط به `@aispeaking/domain` و `@aispeaking/ui` وابسته است.
- **دلیل**: رعایت قانون جداسازی عمودی فیچرها در `AGENTS.md` و امکان بارگذاری تنبل (`React.lazy`) برای مسیر `/placement-test` در `client-app/src/App.tsx`.
- **جایگزین بررسی‌شده**: قرار دادن در `@aispeaking/feature-profile` (رد شد تا باندل پروفایل سنگین نشود و مسیر `/placement-test` مستقل لود شود).

### ۲. پیاده‌سازی جابه‌جایی بین سوالات (Pager) در وب
- **تصمیم**: رندر سوال فعال در کانتینر اسلایدی با انیمیشن سبک `transform`/`opacity` (با احترام به `prefers-reduced-motion`) به همراه پشتیبانی از سوایپ لمسی و کلیدهای جهت‌نما، همگام با `currentQuestionIndex` در `PlacementTestContract`.
- **دلیل**: حفظ حس `HorizontalPager` در موبایل و دسترسی‌پذیری کیبورد در دسکتاپ بدون اضافه کردن کتابخانه سنگین اسلایدر.

### ۳. ایزوله‌سازی BiDi و تایپوگرافی
- **تصمیم**: اعمال `dir="ltr"` و `unicode-bidi: isolate` روی متن سوال، سطر `OptionSelectableCard` و بخش مقایسه پاسخ‌ها در `QuestionReviewDialog` با فونت انگلیسی، در حالی که هدر، برچسب سطح و آمارها کاملاً RTL و با ارقام فارسی (`toFaDigits`) نمایش داده می‌شوند.
- **دلیل**: جلوگیری از به‌هم‌ریختگی علائم نگارشی انگلیسی (مثل `... ?` و پرانتز) و نشان‌های `A/B/C/D` در چیدمان راست‌به‌چپ.

### ۴. به‌روزرسانی سطح کاربر در پروفایل پس از اتمام
- **تصمیم**: در صورت لاگین بودن کاربر، بک‌اند هنگام `POST /api/v2/placement/evaluate` فیلد `languageLevel` کاربر را در دیتابیس ذخیره می‌کند. هنگام بازگشت کاربر به `/profile`، صفحه پروفایل اطلاعات کاربر را مجدداً دریافت کرده و سطح جدید در `PlacementTestCard` نمایش داده می‌شود.

## ریسک‌ها و راه‌حل‌ها (Risks / Trade-offs)
- **خروج تصادفی در میانه آزمون** ← هنگام کلیک روی `AppBackButton` در حین آزمون (`questions.isNotEmpty() && evaluationResult === null`)، دیالوگ `PlacementExitConfirmDialog` نمایش داده می‌شود.
- **خطای شبکه هنگام ثبت نهایی پاسخ‌ها** ← در صورت خطای `POST /api/v2/placement/evaluate`، سوالات و `selectedAnswers` کاربر حفظ می‌شوند و پیام خطا با امکان تلاش مجدد نمایش داده می‌شود.
