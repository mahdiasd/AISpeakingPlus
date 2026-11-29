# طراحی فنی: جدول رتبه‌بندی (Leaderboard)

## کلاینت
- `LeaderboardViewModel` در `feature/main/leaderboard/` وضعیت را در `LeaderboardUiState` (`isLoading`, `isRefreshing`, `leaderboard`, `errorMessage`) نگهداری می‌کند و در `init` متد `loadLeaderboard()` را با `page = 1, pageSize = 50` صدا می‌زند.
- در `JourneyMapScreen` نیز امکان باز کردن `JourneyLeaderboardSheet` با استفاده از `getJourneyLeaderboardUseCase` در `JourneyMapViewModel` فراهم شده است.

## سرور (`leaderboardRouting`)
- مسیر `GET /api/v2/leaderboard/journey` با `authenticate(MyConstant.USER_JWT_NAME, optional = true)` پیاده‌سازی شده است تا کاربران مهمان هم بتوانند جدول رتبه‌ها را مشاهده کنند و برای کاربران لاگین‌شده `currentUserId` به `LeaderboardRepo.getLeaderboard` ارسال شود.
