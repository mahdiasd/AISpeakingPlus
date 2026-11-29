# طراحی فنی: پروفایل و تنظیمات کاربر (Profile & Settings)

## کلاینت (`feature/profile`)
- `ProfileViewModel` وضعیت را در `ProfileUiState` مدیریت می‌کند (`isLoading`, `user`, `showAvatarPicker`, `showEditNameDialog`, `editNameError`, `showSignOutDialog`, `showLevelPicker`, `isSaving`, `themeMode`).
- هنگام مقداردهی اولیه، کلید تم از `ThemeRepository` خوانده شده و `ThemeController.initialize` تنظیم می‌شود.
- اجزای رابط کاربری در `feature/profile/component/`:
  - `ProfileHeaderCard`، `GuestBannerCard`، `AchievementStatsCard`، `PlacementTestCard`، `SubscriptionCard`، `ThemeSelectionCard`، `SupportCard`، `StoryVideoCard`
  - دیالوگ‌ها و شیت‌ها: `AvatarPickerDialog`، `EditNickNameDialog`، `LevelPickerBottomSheet`، `PlacementTestIntroDialog`، `SignOutConfirmDialog`
- برای نام مستعار، اعتبارسنجی ۲ تا ۵۰ نویسه پیش از ارسال به `UpdateUserProfileUseCase` انجام می‌شود.

## سرور (`UserRouting`)
- مسیرهای `/api/v2/user/profile` (`GET` و `PUT`) تحت احراز هویت `USER_JWT_NAME` قرار دارند.
- در `PUT /api/v2/user/profile`، اگر `nickName` ارسال شده باشد، طول پس از `trim()` بین ۲ تا ۵۰ نویسه بررسی شده و در غیر این صورت `400 Bad Request` برگردانده می‌شود.
