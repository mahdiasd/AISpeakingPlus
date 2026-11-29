# طراحی فنی: نقشه مسیر و لیست مراحل (Journey Map & Stages)

## نقشه مسیر (`feature/main`)
- `JourneyMapViewModel` وضعیت مسیر یادگیری را در `JourneyMapUiState` نگه می‌دارد:
  - `currentStage`: مرحله انتخاب‌شده برای پیش‌نمایش (`viewingStage`) یا اولین مرحله با `stars == 0` یا آخرین مرحله.
  - `totalStarsEarned`: مجموع ستاره‌های همه مراحل.
  - `pastStages`: مراحل قبل از مرحله فعال یا دارای ستاره.
  - `dueLeitnerCardsCount`: تعداد کارت‌های سررسیدشده لایتنر برای نمایش روی تب کناری.
  - پشتیبانی از ثبت‌نام درون‌برنامه‌ای (`RegisterBottomSheet` با مراحل `registerStep` ۱ و ۲ و فراخوانی `SyncGuestProgressUseCase`).

## لیست مراحل (`feature/stages_list`)
- `StagesListViewModel` در `init` مراحل را از `GetStagesUseCase(tier)` دریافت و بر اساس `orderIndex` مرتب می‌کند.
- `StagesListScreen` مراحل را در قالب فازها (`PhaseHeaderCard`)، کارت آمار (`StagesHeaderStatsCard`) و کارت مرحله (`StageListItemCard`) رندر می‌کند.

## سرور (`stageRouting` و `StageRepository`)
- `GET /api/v2/stages`: با `authenticate(MyConstant.USER_JWT_NAME, optional = true)` کار می‌کند، تعلیق کاربر را با `enforceNotSuspended` بررسی می‌کند و `StageCatalogResponse` برمی‌گرداند.
- `GET /api/v2/stages/{stageId}`: جزئیات مرحله را با `enforceStageAccess` کنترل کرده و `StageDetailResponse` را برمی‌گرداند.
