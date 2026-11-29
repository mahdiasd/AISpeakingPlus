# طراحی فنی: آزمون تعیین سطح (Placement Test)

## کلاینت (`feature/profile/placement`)
- `PlacementTestViewModel` از طریق `GetPlacementQuestionsUseCase` و `SubmitPlacementTestUseCase` با بک‌اند ارتباط برقرار می‌کند.
- رویدادهای `PlacementTestUiEvent` شامل `SelectOption`، `PageChanged`، `NextQuestion`، `PreviousQuestion`، `SubmitTest`، `RetryLoad`، `RetakeTest`، `ToggleReviewDialog` و دیالوگ‌های خروج/پایان زودهنگام است.
- اجزای رابط کاربری: `PlacementProgressBar`، `QuestionSlideCard`، `OptionSelectableCard`، `PlacementExitConfirmDialog`، `PlacementEarlyFinishDialog`، `PlacementResultView` و `QuestionReviewDialog`.

## سرور (`feature/placement`)
- `placementRouting` مسیرهای `/api/v2/placement/questions` (`GET`) و `/api/v2/placement/evaluate` (`POST`) را با `authenticate(MyConstant.USER_JWT_NAME, optional = true)` ارائه می‌دهد.
- `PlacementEvaluationService.generateSession` از جدول `PlacementQuestionsTable` برای هر سطح (`A1`..`C1`) ۴ سوال تصادفی می‌گیرد و جلسه را در `PlacementSessionsTable` ذخیره می‌کند.
- `PlacementEvaluationService.evaluateSession` پاسخ‌ها را مقایسه کرده، درصد نمره و سطح CEFR را محاسبه می‌کند، وضعیت جلسه را `isCompleted = true` می‌گذارد، برای کاربران غیرمهمان ستون `UserTable.languageLevel` را به‌روزرسانی می‌کند و لیست کامل `reviewItems` را برمی‌گرداند.
