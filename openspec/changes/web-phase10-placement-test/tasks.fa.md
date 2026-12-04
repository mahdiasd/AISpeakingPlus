# تسک‌ها: فاز ۱۰ وب — صفحه آزمون تعیین سطح انگلیسی (`12-placement-test`)

## ۱. لایه Domain (`@aispeaking/domain`)

- [ ] 1.1 ساخت فایل `web/packages/domain/src/models/placement.ts` شامل `LanguageLevel`، `PlacementQuestion`، `PlacementQuestionsResponse`، `PlacementSubmission`، `QuestionReviewItem`، `PlacementEvaluationResult` و توابع کمکی رنگ/نشان سطوح CEFR و خروجی گرفتن از `web/packages/domain/src/index.ts`. تایید با `pnpm --dir web --filter @aispeaking/domain typecheck`.
- [ ] 1.2 ساخت `web/packages/domain/src/repositories/placementTestRepository.ts` (`PlacementTestRepository`) و `web/packages/domain/src/usecases/placementUseCases.ts` (`GetPlacementQuestionsUseCase` و `SubmitPlacementTestUseCase`)، افزودن تست‌های واحد در `placementUseCases.test.ts` و تایید پاس شدن `pnpm --dir web --filter @aispeaking/domain test`.

## ۲. لایه API Client (`@aispeaking/api`)

- [ ] 2.1 ساخت `placementDto.ts`، `placementMapper.ts` و `placementApi.ts` برای اندپوینت‌های `GET /api/v2/placement/questions` و `POST /api/v2/placement/evaluate` (سازگار با `SuccessResponse<T>` و JWT اختیاری) و تایید typecheck پکیج `@aispeaking/api`.
- [ ] 2.2 ساخت `placementTestRepositoryImpl.ts`، خروجی گرفتن از `index.ts`، افزودن تست‌های واحد در `placementRepository.test.ts` برای بررسی بدنه درخواست، نگاشت پاسخ و خطاها و پاس شدن `pnpm --dir web --filter @aispeaking/api test`.

## ۳. پکیج فیچر (`@aispeaking/feature-placement`)

- [ ] 3.1 راه‌اندازی ساختار پکیج `web/packages/features/placement` (`package.json`، `tsconfig.json`، `vitest.config.ts`، `src/testSetup.ts`، `src/index.ts`) با وابستگی صرف به `@aispeaking/domain` و `@aispeaking/ui` (بدون ایمپورت بین فیچرها).
- [ ] 3.2 پیاده‌سازی `PlacementTestContract.ts` و `usePlacementTestController.ts` (الگوی MVI: لود اولیه، تلاش مجدد، انتخاب گزینه، ناوبری قبلی/بعدی، دیالوگ تایید خروج، دیالوگ اتمام زودهنگام، ثبت آزمون با حفظ پاسخ‌ها هنگام خطا، آزمون دوباره و دیالوگ مرور) همراه با تست واحد `usePlacementTestController.test.ts`.
- [ ] 3.3 پیاده‌سازی کامپوننت‌های UI منطبق با Compose (`PlacementTestScreen.tsx`، `PlacementProgressBar.tsx`، `QuestionSlideCard.tsx`، `OptionSelectableCard.tsx`، `PlacementExitConfirmDialog.tsx`، `PlacementEarlyFinishDialog.tsx`، `PlacementResultView.tsx`، `QuestionReviewDialog.tsx`) با سطوح شیشه‌ای `GlassCard`/`GlassPanel` روی `NoiseBg`، `AppBackButton` در بالا-راست، ایزوله‌سازی `dir="ltr"` روی متن و گزینه‌های انگلیسی، پشتیبانی سوایپ لمسی و کلید جهت‌نما، و تست‌های `PlacementTestScreen.test.tsx`.

## ۴. اتصال در کلاینت وب (`@aispeaking/client-app`)

- [ ] 4.1 افزودن `@aispeaking/feature-placement` به `web/apps/client-app/package.json` و رجیستر کردن `GetPlacementQuestionsUseCase` و `SubmitPlacementTestUseCase` در `src/di/container.ts`.
- [ ] 4.2 ساخت `PlacementTestRoute.tsx` با Lazy Loading، جایگزینی `PlacementTestPlaceholderPage` در `src/App.tsx` برای مسیر `/placement-test` و حذف کامپوننت Placeholder استفاده‌نشده.

## ۵. یکپارچه‌سازی و تست مرورگر

- [ ] 5.1 اجرای `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` بدون خطا.
- [ ] 5.2 تست `/app/placement-test` در مرورگر (Playwright) در ابعاد دسکتاپ (`1280x900`) و موبایل (`390x844`) و هر دو تم روشن و تاریک: حالت مهمان و لاگین (صفر خطای `401`، `console.error` و `pageerror`)، انتخاب گزینه و جابه‌جایی بین سوالات، صحت BiDi/LTR متن‌های انگلیسی، دیالوگ‌های خروج و اتمام زودهنگام، صفحه نتیجه، دیالوگ مرور پاسخ‌ها و آزمون دوباره.
