# پروپوزال: فاز ۱۰ وب — صفحه آزمون تعیین سطح انگلیسی (`12-placement-test`)

## چرا؟ (Why)
در حال حاضر در کلاینت وب React (`web/apps/client-app`)، مسیر `/placement-test` یک صفحه موقت (`PlacementTestPlaceholderPage`) نمایش می‌دهد؛ در حالی که صفحه پروفایل (`@aispeaking/feature-profile`) کارت `PlacementTestCard` و دیالوگ `PlacementTestIntroDialog` را دارد و کاربر را به `/placement-test` هدایت می‌کند. از طرف دیگر، نسخه Compose (`feature/profile/placement/`) تجربه کامل آزمون تعیین سطح ۲۰ سوالی (سطوح A1 تا C1) را پیاده‌سازی کرده و بک‌اند Ktor (`placementRouting.kt`) نیز اندپوینت‌های `GET /api/v2/placement/questions` و `POST /api/v2/placement/evaluate` را برای کاربران لاگین‌شده و مهمان (`optional = true`) آماده دارد. پیاده‌سازی این صفحه در React وب باعث تطابق کامل با Compose می‌شود و نیازی به تغییر بک‌اند ندارد.

## چه چیزهایی تغییر می‌کند؟ (What Changes)
- **بک‌اند (`server/`)**: نیاز به تغییر کد ندارد. اندپوینت‌های `GET /api/v2/placement/questions` و `POST /api/v2/placement/evaluate` هر دو JWT اختیاری (مهمان و کاربر لاگین‌شده)، ساختار `SuccessResponse<T>` و مستندات OpenAPI 3.0.3 (`.describe {}`) را دارند.
- **لایه Domain (`@aispeaking/domain`)**:
  - افزودن `models/placement.ts` شامل `PlacementQuestion`، `PlacementQuestionsResponse`، `PlacementSubmission`، `QuestionReviewItem`، `PlacementEvaluationResult` و تایپ `LanguageLevel` به همراه توابع کمکی رنگ/نشان سطوح CEFR.
  - افزودن `repositories/placementTestRepository.ts` (`PlacementTestRepository`) و `usecases/placementUseCases.ts` (`GetPlacementQuestionsUseCase` و `SubmitPlacementTestUseCase`).
- **لایه API Client (`@aispeaking/api`)**:
  - افزودن `dto/placementDto.ts`، `mappers/placementMapper.ts`، `api/placementApi.ts` و `repositories/placementTestRepositoryImpl.ts` برای ارتباط با `GET /api/v2/placement/questions` و `POST /api/v2/placement/evaluate`.
- **پکیج فیچر (`@aispeaking/feature-placement`)**:
  - ایجاد پکیج ایزوله با الگوی MVI (`PlacementTestContract.ts` و `usePlacementTestController.ts`) با تطابق کامل با Compose:
    1. هدر متقارن RTL با دکمه بازگشت (`AppBackButton`) در بالا-راست (در حین آزمون دیالوگ تایید خروج را باز می‌کند و پس از اتمام یا در حالت خالی مستقیماً برمی‌گردد)، عنوان وسط‌چین «آزمون تعیین سطح انگلیسی» و دکمه قرصی «اتمام آزمون» در بالا-چپ.
    2. نوار پیشرفت (`PlacementProgressBar`) با شمارنده «سوال X از ۲۰»، نشان «Y پاسخ‌داده‌شده» و نوار گرادیانت متحرک.
    3. کارت سوال (`QuestionSlideCard`) با امکان جابه‌جایی بین صفحات: نشان سطح (`سطح A1` تا `C1`)، متن سوال انگلیسی (`dir="ltr"` و `unicode-bidi: isolate`) و ۴ گزینه (`OptionSelectableCard` با نشان `A` تا `D` و متن LTR).
    4. نوار اکشن پایین: دکمه «قبلی»، «بعدی» (یا «ثبت و مشاهده نتیجه» در سوال آخر) و لینک «نمی‌تونی به بقیه سوالات جواب بدی؟ اتمام آزمون».
    5. دیالوگ‌های `PlacementExitConfirmDialog` و `PlacementEarlyFinishDialog`.
    6. نمای نتیجه (`PlacementResultView`): نشان دایره‌ای گرادیانت سطح (A1 تا C1)، عنوان «سطحت مشخص شد! 🎉»، توضیحات فارسی سرور، کارت آمار ۳ ستونه (`نمره کل`، `پاسخ‌های صحیح`، `پاسخ‌های نادرست`)، دکمه‌های «مرور سوالات و پاسخ‌ها»، «آزمون دوباره» و «ثبت و بازگشت».
    7. دیالوگ مرور پاسخ‌ها (`QuestionReviewDialog`): لیست تمام سوالات ارزیابی‌شده با نشان «پاسخ صحیح» / «پاسخ اشتباه»، پاسخ کاربر و گزینه صحیح.
- **اپلیکیشن کلاینت (`@aispeaking/client-app`)**:
  - رجیستر کردن UseCaseهای جدید در `src/di/container.ts`، ساخت `PlacementTestRoute.tsx` با Lazy Loading در `src/App.tsx` و جایگزینی `PlacementTestPlaceholderPage`.

## قابلیت‌ها (Capabilities)
### قابلیت‌های جدید
- ندارد (پیاده‌سازی اسپک موجود `12-placement-test` در کلاینت وب React).

### قابلیت‌های تغییریافته
- `12-placement-test`: مستندسازی پیاده‌سازی وب React (`@aispeaking/feature-placement` در مسیر `/placement-test`) با تطابق کامل با Compose، استفاده از سطوح شیشه‌ای (`GlassCard` / `GlassPanel`) روی `NoiseBg`، ایزوله‌سازی BiDi/LTR برای متن‌های انگلیسی و پشتیبانی از دسکتاپ و موبایل در تم روشن و تاریک.

## تاثیر (Impact)
- **پکیج جدید وب**: `web/packages/features/placement` (`@aispeaking/feature-placement`).
- **پکیج‌های به‌روزرسانی‌شده وب**: `web/packages/domain`، `web/packages/api-client`، `web/apps/client-app`.
- **بدون تغییر در**: `server/` (بک‌اند آماده است)، کدهای Compose (`feature/profile/placement`) و سایر پکیج‌های فیچر وب.
