# چک‌لیست اجرا: فاز ۶ وب — صفحه پروفایل و تنظیمات (`11-profile-settings`)

## ۱. لایه Domain (`@aispeaking/domain`)

- [ ] 1.1 افزودن مدل‌های `DetailedUserProfile`، `SubscriptionSummary`، `UpdateProfileInput` و `ThemeMode` (`'system' | 'dark' | 'light'`) در `web/packages/domain/src/models/userProfile.ts`، اینترفیس‌های `UserProfileRepository` و `ThemeRepository` در `web/packages/domain/src/repositories/` و اکسپورت آن‌ها از `index.ts`؛ تایید عبور `pnpm --dir web --filter @aispeaking/domain typecheck`.
- [ ] 1.2 پیاده‌سازی `GetUserProfileUseCase`، `UpdateUserProfileUseCase` (با اعتبارسنجی ۲ تا ۵۰ نویسه روی `nickName` پس از trim)، `GetThemeModeUseCase` و `SetThemeModeUseCase` در `web/packages/domain/src/usecases/` و پاس شدن تست‌های واحد در `web/packages/domain/src/__tests__/profileUseCases.test.ts`.

## ۲. کلاینت API و ذخیره‌سازی (`@aispeaking/api`)

- [ ] 2.1 افزودن `userProfileDto.ts`، `UserProfileApi` (`GET /api/v2/user/profile` و `PUT /api/v2/user/profile`) و `mapDetailedUserProfileDtoToDomain` منطبق با اسکیمای OpenAPI 3.0.3.
- [ ] 2.2 پیاده‌سازی `UserProfileRepositoryImpl` (ساخت پروفایل مهمان محلی همراه با آمار `guestProgressStorage` بدون درخواست `401`، بازگشت به مهمان در خطای `401` و همگام‌سازی `StorageKeys.USER` بعد از `PUT`) و `ThemeRepositoryImpl` (`StorageKeys.THEME_MODE`) همراه با پاس شدن تست‌های واحد در `web/packages/api-client/src/__tests__/userProfileRepository.test.ts`.

## ۳. دارایی‌ها و آیکون‌های سیستم طراحی (`@aispeaking/ui`)

- [ ] 3.1 کپی ۲۴ تصویر آواتار (`avatar_g1` تا `avatar_g12` و `avatar_b1` تا `avatar_b12`) در `web/packages/design-system/src/assets/avatars/`، اکسپورت `PROFILE_AVATARS` و `resolveProfileAvatarUrl` در `avatars.ts` و تایید تست واحد برای رزولوشن همه کلیدها.
- [ ] 3.2 بررسی و اکسپورت آیکون‌های پروفایل (`EditIcon`، `SunIcon`، `MoonIcon`، `SystemThemeIcon`، `SignOutIcon`، `VideoIcon`، `PlacementIcon`، `DoneIcon`، `SupportIcon`) در `Icons.tsx` و تایید `typecheck` و `test` پکیج `@aispeaking/ui`.

## ۴. پکیج فیچر پروفایل (`@aispeaking/feature-profile`)

- [ ] 4.1 ایجاد ساختار اولیه `web/packages/features/profile` (`package.json`، `tsconfig.json`، `vitest.config.ts`) با وابستگی صرف به `@aispeaking/domain` و `@aispeaking/ui` و تایید `pnpm --dir web install --offline`.
- [ ] 4.2 پیاده‌سازی `ProfileContract.ts` و `useProfileController.ts` (مدیریت MVI، بارگذاری پروفایل، اعتبارسنجی نام مستعار، بروزرسانی آواتار/سطح زبان، تغییر آنی تم، محو خودکار خطا پس از ۳.۵ ثانیه و خروج با `LogoutUseCase`).
- [ ] 4.3 پیاده‌سازی `ProfileScreen.tsx` واکنش‌گرا (RTL/BiDi) با سطوح شیشه‌ای Apple Liquid Glass — `GlassPanel` برای `ProfileHeaderCard`، `AchievementStatsCard` و `ThemeSelectionCard`، و `GlassCard` (با `tone`های `violet`/`gold`/`ruby`/`blue`/`sky`/`slate`) برای `GuestBannerCard`، `SubscriptionCard`، `PlacementTestCard`، `StoryVideoCard` و `SupportCard`، به‌همراه `AvatarPickerDialog`، `EditNickNameDialog`، `LevelPickerBottomSheet`، `PlacementTestIntroDialog` و `SignOutConfirmDialog` — و تایید تست‌های واحد در `ProfileScreen.test.tsx`.

## ۵. اتصال در کلاینت اپلیکیشن (`@aispeaking/client-app`)

- [ ] 5.1 افزودن `@aispeaking/feature-profile` به `web/apps/client-app/package.json` و سیم‌کشی مخازن و UseCaseهای پروفایل و تم در `src/di/container.ts`.
- [ ] 5.2 یکپارچه‌سازی `useThemeSync` در `src/theme/useThemeMode.ts` با `ThemeMode` برای اعمال آنی `data-theme` هنگام کلیک و تغییر تنظیمات سیستم‌عامل.
- [ ] 5.3 ایجاد `src/routes/ProfileRoute.tsx` (Lazy-loaded) و جایگزینی `ProfilePlaceholderPage` در `App.tsx` (اتصال افکت‌های ناوبری به `/login`، `/subscription`، `/intro` با `source: 'profile'` و `/placement-test`).

## ۶. یکپارچه‌سازی و راستی‌آزمایی مرورگر

- [ ] 6.1 اجرای `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` و اطمینان از صفر بودن خطا.
- [ ] 6.2 تست مرورگر `/app/profile` با Playwright در ابعاد دسکتاپ (`1280x900`) و موبایل (`390x844`) در هر دو تم تاریک و روشن، برای حالت مهمان (بدون خطای `401` و نمایش `GuestBannerCard`) و کاربر احرازشده (`09152413498` / کد `87799`: ویرایش نام و اعتبارسنجی، انتخاب آواتار، شیت سطح زبان، تغییر تم، بازپخش ویدیوی معرفی، دیالوگ پشتیبانی و خروج از حساب) بدون هیچ `console.error` یا `pageerror`.
