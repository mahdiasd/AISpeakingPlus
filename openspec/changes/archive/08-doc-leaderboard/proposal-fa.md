# پروپوزال: مستندسازی جدول رتبه‌بندی (Leaderboard)

## چرا (Why)

جدول رتبه‌بندی کاربران بر اساس مجموع ستاره‌های کسب‌شده در مسیر یادگیری، هم به‌صورت صفحه مستقل (`LeaderboardScreen`) و هم به‌صورت شیت داخل نقشه مسیر (`JourneyLeaderboardSheet`) پیاده‌سازی شده است و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **اندپوینت رتبه‌بندی (`/api/v2/leaderboard/journey`)**: دریافت لیست رتبه‌بندی صفحه‌بندی‌شده (`page`, `pageSize`) مرتب‌شده بر اساس `totalStars` به همراه رتبه کاربر فعلی (`currentUserRank`) برای کاربران احراز هویت‌شده و مهمان (`optional = true`).
- **صفحه و شیت رتبه‌بندی (`LeaderboardScreen` و `JourneyLeaderboardSheet`)**: نمایش سه‌نفر اول (Podium) و لیست کاربران، وضعیت بارگذاری و تازه‌سازی (`isRefreshing`) و مدیریت خطای اتصال.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `leaderboard`: رتبه‌بندی کاربران بر اساس مجموع ستاره‌ها، نمایش رتبه کاربر فعلی و صفحه‌بندی در صفحه مستقل و شیت نقشه مسیر.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/main/leaderboard/` (`LeaderboardScreen`, `LeaderboardViewModel`), `feature/main/JourneyLeaderboardSheet.kt`, `JourneyMapViewModel.kt`
- **سرور**: `server/.../feature/leaderboard/` (`leaderboardRouting.kt`, `LeaderboardRepo.kt`, `LeaderboardDtos.kt`)
