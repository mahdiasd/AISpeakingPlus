# Spec Delta: جدول رتبه‌بندی (Leaderboard)

## Purpose

تعریف رفتار جدول رتبه‌بندی کاربران بر اساس مجموع ستاره‌های کسب‌شده در مسیر یادگیری، شامل دریافت صفحه‌بندی‌شده از سرور و نمایش در صفحه مستقل و شیت نقشه مسیر.

## ADDED Requirements

### Requirement: Paginated Journey Leaderboard Retrieval
The server SHALL expose `GET /api/v2/leaderboard/journey` with optional JWT authentication and `page` (default 1) and `pageSize` (default 20) query parameters, returning users ranked by `totalStars` alongside the authenticated user's rank in `LeaderboardResponse`.

#### Scenario: دریافت جدول رتبه‌بندی با پارامترهای صفحه‌بندی
- **WHEN** کلاینت درخواست `GET /api/v2/leaderboard/journey?page=1&pageSize=50` ارسال کند
- **THEN** سرور لیست رتبه‌بندی کاربران را بر اساس مجموع ستاره‌ها همراه با جایگاه کاربر فعلی (در صورت لاگین بودن) برمی‌گرداند

### Requirement: Leaderboard Screen and Journey Sheet Display
The client SHALL render the leaderboard both in `LeaderboardScreen` (via `LeaderboardViewModel`) and inside `JourneyLeaderboardSheet` on the journey map, supporting pull-to-refresh and network error feedback.

#### Scenario: بارگذاری و تازه‌سازی جدول رتبه‌بندی
- **WHEN** کاربر صفحه رتبه‌بندی را باز کند یا درخواست تازه‌سازی (`isRefresh = true`) دهد
- **THEN** `LeaderboardViewModel` رویداد آنالیتیکس `EVENT_LEADERBOARD_OPENED` را ثبت کرده، داده‌ها را از `GetJourneyLeaderboardUseCase` دریافت و لیست رتبه‌ها را نمایش می‌دهد
