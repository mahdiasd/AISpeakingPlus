# پروپوزال: مستندسازی آزمون تعیین سطح (Placement Test)

## چرا (Why)

ماژول آزمون تعیین سطح (Placement Test) برای سنجش سطح زبان انگلیسی کاربران (A1 تا C1) به صورت ۲۰ سوالی طبقه‌بندی‌شده در کلاینت و سرور پیاده‌سازی شده است، اما مستندات رسمی OpenSpec آن ثبت نشده بود.

## چه چیزهایی مستند می‌شود (What Changes)

- **تولید جلسه آزمون (`GET /api/v2/placement/questions`)**: انتخاب تصادفی ۴ سوال از هر سطح CEFR (`A1`, `A2`, `B1`, `B2`, `C1` — مجموعاً ۲۰ سوال) از `PlacementQuestionsTable`، بر زدن گزینه‌ها، ثبت جلسه (`sess_<UUID>`) در `PlacementSessionsTable` و ارسال سوالات بدون کلید پاسخ صحیح (قابل دسترس برای کاربران لاگین‌شده و مهمان با `optional = true`).
- **رابط کاربری آزمون (`PlacementTestScreen` و `PlacementTestViewModel`)**: پیمایش صفحه‌ای سوالات (`QuestionSlideCard` و `PlacementProgressBar`)، انتخاب گزینه (`OptionSelectableCard`)، دیالوگ تایید خروج (`PlacementExitConfirmDialog`) و دیالوگ پایان زودهنگام (`PlacementEarlyFinishDialog`).
- **ارزیابی و مرور نتیجه (`POST /api/v2/placement/evaluate`)**: محاسبه درصد نمره، تعیین سطح CEFR بر اساس آستانه‌های نمره و تعداد پاسخ صحیح هر سطح، ذخیره سطح در `UserTable.languageLevel` (برای کاربران لاگین‌شده)، نمایش نتیجه فارسی (`PlacementResultView`) و دیالوگ مرور تک‌تک سوالات (`QuestionReviewDialog`).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `placement-test`: تولید جلسه آزمون تعیین سطح ۲۰ سوالی، پاسخ‌دهی مرحله‌ای یا پایان زودهنگام، ارزیابی خودکار سطح CEFR و مرور پاسخ‌ها.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/profile/placement/` (`PlacementTestScreen`, `PlacementTestViewModel`, `PlacementTestContract`, `component/*`, تست واحد `PlacementTestViewModelTest`)
- **سرور**: `server/.../feature/placement/` (`placementRouting.kt`, `PlacementEvaluationService.kt`, `PlacementTables.kt`, `PlacementSeedData.kt`, `PlacementServerDtos.kt`)
