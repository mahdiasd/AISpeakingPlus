# پروپوزال: فاز ۶ وب — صفحه پروفایل و تنظیمات (`11-profile-settings`)

## چرا (Why)
در فاز ۵ (`web-phase5-stage-list`) مسیر `/stages` تکمیل شد، اما مسیر `/profile` در `web/apps/client-app` هنوز به صفحه موقت `ProfilePlaceholderPage` متصل است. برای رسیدن به هم‌ترازی کامل با `ProfileScreen.kt` و سند `openspec/specs/11-profile-settings/spec.md`، کلاینت وب React به صفحه کامل پروفایل و تنظیمات نیاز دارد تا کاربران احرازشده و مهمان بتوانند هویت کاربری، آمار پیشرفت و وضعیت اشتراک خود را ببینند، نام مستعار، آواتار و سطح زبان (CEFR) را ویرایش کنند، تم (`system` / `dark` / `light`) را تغییر دهند، ویدیوی معرفی را بازپخش کنند، با پشتیبانی ارتباط بگیرند، آزمون تعیین سطح را شروع کنند و از حساب خارج شوند.

## تغییرات (What Changes)
- **لایه Domain (`@aispeaking/domain`)**:
  - افزودن مدل‌های `DetailedUserProfile`، `SubscriptionSummary`، `UpdateProfileInput` و `ThemeMode` (`'system' | 'dark' | 'light'`).
  - افزودن اینترفیس‌های `UserProfileRepository` (`getProfile()`, `updateProfile(input)`) و `ThemeRepository` (`getThemeMode()`, `saveThemeMode(mode)`).
  - افزودن UseCaseهای `GetUserProfileUseCase`، `UpdateUserProfileUseCase` (با اعتبارسنجی طول ۲ تا ۵۰ نویسه روی `nickName` پس از trim)، `GetThemeModeUseCase` و `SetThemeModeUseCase`.
- **کلاینت API (`@aispeaking/api`)**:
  - افزودن `UserProfileApi` (`GET /api/v2/user/profile` و `PUT /api/v2/user/profile`) و `userProfileDto.ts` (`DetailedUserProfileResponseDto`، `SubscriptionSummaryDto`، `UpdateProfileRequestDto`) منطبق با اسکیمای OpenAPI 3.0.3 بک‌اند.
  - افزودن `UserProfileRepositoryImpl` (مدیریت حالت مهمان به‌صورت محلی بدون ارسال درخواست `401`، تجمیع آمار `guest_stage_progress` برای مهمان و همگام‌سازی `StorageKeys.USER` پس از بروزرسانی پروفایل).
  - افزودن `ThemeRepositoryImpl` متصل به `StorageAdapter` (`StorageKeys.THEME_MODE`).
- **سیستم طراحی (`@aispeaking/ui`)**:
  - بسته‌بندی ۲۴ آواتار پیش‌فرض پروفایل (`avatar_g1` تا `avatar_g12` و `avatar_b1` تا `avatar_b12`) همراه با تابع کمکی `resolveProfileAvatarUrl` و `PROFILE_AVATARS` برای استفاده در `GameAvatar` و `AvatarPickerDialog`.
  - بررسی و اکسپورت آیکون‌های مورد نیاز پروفایل (`EditIcon`، `SunIcon`، `MoonIcon`، `SystemThemeIcon`، `SignOutIcon`، `VideoIcon`، `PlacementIcon`، `DoneIcon`، `SupportIcon`).
- **پکیج فیچر پروفایل (`@aispeaking/feature-profile`)**:
  - ایجاد `web/packages/features/profile` با معماری Clean + MVI (`ProfileContract.ts`، `useProfileController.ts`، `ProfileScreen.tsx`) و کامپوننت‌های هم‌تراز با طراحی شیشه‌ای Apple Liquid Glass (`GlassPanel` و `GlassCard`) و دیالوگ‌ها/شیت‌های مربوطه.
- **اپلیکیشن کلاینت (`@aispeaking/client-app`)**:
  - اتصال `UserProfileRepositoryImpl`، `ThemeRepositoryImpl` و UseCaseهای جدید در `web/apps/client-app/src/di/container.ts`.
  - یکپارچه‌سازی `useThemeSync` با `ThemeMode` (`system` / `dark` / `light`) برای اعمال آنی روی `document.documentElement[data-theme]`.
  - جایگزینی `ProfilePlaceholderPage` در مسیر `/profile` در `App.tsx` با `ProfileRoute.tsx` (Lazy-loaded) و افزودن مسیر `/placement-test` (صفحه موقت تا فاز آزمون تعیین سطح).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید
<!-- ندارد — پیاده‌سازی مشخصات موجود 11-profile-settings. -->

### قابلیت‌های تغییریافته
- `11-profile-settings`: پیاده‌سازی کامل فیچر پروفایل و تنظیمات در کلاینت وب React (`@aispeaking/feature-profile`) در مسیر `/profile`، شامل پروفایل محلی امن برای مهمان، اتصال به `GET`/`PUT /api/v2/user/profile`، ویرایش نام مستعار/آواتار/سطح زبان، ذخیره تم (`system` / `dark` / `light`)، دیالوگ‌های پشتیبانی و آزمون تعیین سطح، بازپخش ویدیوی معرفی و خروج از حساب.

## تاثیر (Impact)
- **پکیج جدید**: `web/packages/features/profile` (`@aispeaking/feature-profile`).
- **پکیج‌های بروزرسانی‌شده وب**: `web/packages/domain`، `web/packages/api-client`، `web/packages/design-system`، `web/apps/client-app`.
- **بدون تغییر در بک‌اند**: اندپوینت‌های `GET /api/v2/user/profile` و `PUT /api/v2/user/profile` از قبل در `UserRouting.kt` آماده هستند.
- **بدون تغییر** در کدهای Compose اندروید/KMP (`feature/profile/`).
