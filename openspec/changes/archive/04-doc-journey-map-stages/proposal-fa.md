# پروپوزال: مستندسازی نقشه مسیر و لیست مراحل (Journey Map & Stages)

## چرا (Why)

نقشه مسیر آموزشی (Journey Map) و لیست دسته‌بندی‌شده مراحل (Stages List) هسته اصلی پیشرفت داستانی کاربر در AISpeakingPlus هستند و منطق قفل/باز بودن مراحل، بریفینگ، ثبت‌نام درون‌برنامه‌ای (`RegisterBottomSheet`) و ویدیوی معرفی در آن‌ها پیاده‌سازی شده است. این سند مشخصات رسمی آن‌ها را ثبت می‌کند.

## چه چیزهایی مستند می‌شود (What Changes)

- **نقشه مسیر آموزشی (`JourneyMapScreen` و `JourneyMapViewModel`)**: نمایش مرحله فعال کاربر (`currentStage`)، محاسبه مجموع ستاره‌های کسب‌شده (`totalStarsEarned`)، شیت مراحل گذشته‌شده (`pastStages`)، پیش‌نمایش مرحله گذشته (`viewingStage`)، شمارنده کارت‌های سررسید لایتنر (`dueLeitnerCardsCount`) و راهنمای گام‌به‌گام (`IsGuideCompletedUseCase`).
- **لیست دسته‌بندی‌شده مراحل (`StagesListScreen` و `StagesListViewModel`)**: نمایش فازها (`PhaseHeaderCard`)، کارت آمار کلی (`StagesHeaderStatsCard`) و کارت هر مرحله (`StageListItemCard`) مرتب‌شده بر اساس `orderIndex`.
- **قفل/باز بودن، بریفینگ و ویدیوی معرفی**: دریافت کاتالوگ از `GET /api/v2/stages` و جزئیات مرحله از `GET /api/v2/stages/{stageId}`، کنترل دسترسی (`enforceStageAccess` با وضعیت‌های `UNLOCKED`، `LOCKED_PREVIOUS_STAGE`، `LOCKED_SUBSCRIPTION` و کد `402 PaymentRequired` / `401 Unauthorized`)، نمایش `StageBriefingDialog`، `RegisterBottomSheet` و `IntroVideoScreen`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `journey-map-stages`: نمایش نقشه مسیر و لیست دسته‌بندی‌شده مراحل، کنترل دسترسی و قفل مراحل بر اساس پیشرفت و اشتراک، بریفینگ مرحله و ویدیوی معرفی.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/main/` (`JourneyMapScreen`, `JourneyMapViewModel`, `StageBriefingDialog`, `RegisterBottomSheet`, `IntroVideoScreen`), `feature/stages_list/` (`StagesListScreen`, `StagesListViewModel`, `component/*`)
- **سرور**: `server/.../feature/stage/routing/stageRouting.kt` (`GET /api/v2/stages`, `GET /api/v2/stages/{stageId}`), `StageRepository`, `SubscriptionGate`
