# طراحی فنی: فاز ۶ وب — صفحه پروفایل و تنظیمات (`11-profile-settings`)

## زمینه (Context)
برای انگیزه و دامنه کار به `proposal-fa.md` مراجعه کنید. وضعیت فعلی کدبیس:
- بک‌اند `UserRouting.kt` اندپوینت‌های `GET /api/v2/user/profile` (`DetailedUserProfileResponse`) و `PUT /api/v2/user/profile` (`UpdateProfileRequest` با اعتبارسنجی ۲ تا ۵۰ نویسه برای `nickName`) را ارائه می‌دهد.
- پکیج `@aispeaking/domain` مدل `User` و `AuthRepository` (شامل `logout()`) را دارد، اما `UserProfileApi`، `UserProfileRepository` و `ThemeRepository` هنوز در وب وجود ندارند.
- اپلیکیشن `client-app` در مسیر `/profile` صفحه موقت `ProfilePlaceholderPage` را رندر می‌کند و تم را از طریق `useThemeSync` در `src/theme/useThemeMode.ts` همگام‌سازی می‌کند.
- مسیر `IntroRoute.tsx` از قبل `source = 'profile'` را برای بازگشت به صفحه قبلی پشتیبانی می‌کند و `SupportDialog.tsx` در `@aispeaking/ui` پیاده‌سازی شده است.

## اهداف و غیرهدف‌ها (Goals / Non-Goals)

**اهداف:**
- پیاده‌سازی هم‌تراز با `ProfileScreen.kt` و `ProfileViewModel.kt` در قالب Clean Architecture + MVI در `@aispeaking/domain`، `@aispeaking/api`، `@aispeaking/ui`، `@aispeaking/feature-profile` و `@aispeaking/client-app`.
- جلوگیری از هرگونه درخواست `401 Unauthorized` در حالت مهمان با ساخت پروفایل مهمان محلی و ادغام آمار `guestProgressStorage`.
- تغییر آنی و ماندگار `ThemeMode` (`'system' | 'dark' | 'light'`) همگام با `document.documentElement[data-theme]` و تغییرات سیستم‌عامل.
- افزودن ۲۴ آواتار پیش‌فرض (`avatar_g1`–`avatar_g12` و `avatar_b1`–`avatar_b12`) در `@aispeaking/ui` برای `ProfileHeaderCard` و `AvatarPickerDialog`.
- رعایت کامل چیدمان RTL/BiDi (`AppBackButton` در گوشه بالا-راست با آیکون `>`، عنوان وسط‌چین `"پروفایل کاربری"`، ایزوله‌سازی LTR برای شماره موبایل و کدهای CEFR).

**غیرهدف‌ها:**
- تغییر روت‌ها یا DTOهای بک‌اند Ktor (اندپوینت‌های فعلی کامل و منطبق با spec هستند).
- پیاده‌سازی کامل آزمون تعیین سطح (`12-placement-test`) — مسیر `/placement-test` فعلاً به صفحه موقت هدایت می‌شود.
- تغییر کدهای Compose اندروید/KMP (`feature/profile/`).

## تصمیم‌های معماری (Decisions)

### ۱. جداسازی `UserProfileRepository` و `DetailedUserProfile` (`@aispeaking/domain` و `@aispeaking/api`)
- **مدل‌ها (`web/packages/domain/src/models/userProfile.ts`)**: شامل `SubscriptionSummary`، `DetailedUserProfile`، `UpdateProfileInput` و `ThemeMode`.
- **دلیل جداسازی از `AuthRepository`**: `AuthRepository` متمرکز بر نشست و OTP باقی می‌ماند و `UserProfileRepositoryImpl` مسئول `/api/v2/user/profile`، تجمیع پیشرفت مهمان (`guestProgressStorage`) و همگام‌سازی `StorageKeys.USER` پس از ویرایش است.
- **مدیریت حالت مهمان و `401`**: در نبود `TOKEN`، متد `getProfile()` بدون درخواست شبکه، پروفایل مهمان محلی برمی‌گرداند. اگر پاسخ سرور `401` بود، نشست منقضی‌شده پاک شده و پروفایل مهمان جایگزین می‌شود.

### ۲. یکپارچه‌سازی `ThemeRepository` و `useThemeSync`
- `ThemeRepositoryImpl` کلید `StorageKeys.THEME_MODE` را می‌خواند و ذخیره می‌کند (پیش‌فرض `'system'`).
- `SetThemeModeUseCase` علاوه بر ذخیره در مخزن، تغییر را به‌صورت آنی به `useThemeSync` اطلاع می‌دهد تا ویژگی `data-theme` روی `<html>` بدون رفرش صفحه اعمال شود.

### ۳. دارایی‌های آواتار (`@aispeaking/ui`)
- کپی ۲۴ فایل PNG آواتار از `sharedUI` به `web/packages/design-system/src/assets/avatars/` و اکسپورت `PROFILE_AVATARS` و `resolveProfileAvatarUrl(avatarKey)` با پشتیبانی از کلیدهای `G-1`..`G-12`، `B-1`..`B-12` و `avatar_*`.

### ۴. ساختار MVI پکیج `@aispeaking/feature-profile`
- **`ProfileContract.ts`**: تعریف `ProfileUiState`، `ProfileIntent` و `ProfileEffect` (ناوبری به بازگشت، ورود، اشتراک، آزمون تعیین سطح و ویدیوی معرفی).
- **اعتبارسنجی سمت کلاینت**: `UpdateUserProfileUseCase` نام مستعار را trim کرده و در صورت کمتر بودن از ۲ یا بیشتر بودن از ۵۰ نویسه، خطای `"نام مستعار باید بین ۲ تا ۵۰ نویسه باشد"` برمی‌گرداند.
- **محو خودکار خطا**: در صورت خطای ویرایش هنگام وجود کاربر، پیام خطا پس از `3500ms` به‌صورت خودکار بسته می‌شود.

### ۵. چیدمان واکنش‌گرا و طراحی شیشه‌ای Apple Liquid Glass (`ProfileScreen.tsx`)
- کانتینر تک‌ستونه وسط‌چین (`max-width: 680px` در دسکتاپ و تمام‌عرض با `16px` پدینگ افقی در موبایل) روی پس‌زمینه `var(--game-screen-bg)`.
- نوار بالایی چسبان با `AppBackButton` در بالا-راست (`>`)، عنوان وسط‌چین `"پروفایل کاربری"` و فاصله متقارن `38px` در بالا-چپ.
- تفکیک دقیق کارت‌ها به ترتیب عمودی `ProfileScreen.kt` بین `GlassCard` (تعاملی با specular hairline، glow رنگی و tilt اختیاری دسکتاپ) و `GlassPanel` (`ai-glass-surface`):
  1. `ProfileHeaderCard` (`GlassPanel`): آواتار + دکمه ویرایش، نام نمایشی + دکمه ویرایش، شماره موبایل LTR-ایزوله یا نشان مهمان
  2. `GuestBannerCard` (`GlassCard`، `tone="violet"`، `interactive`): فقط در حالت مهمان
  3. `SubscriptionCard` (`GlassCard`، `tone="gold"` برای مشترک فعال / `tone="ruby"` برای دعوت به ارتقا، `interactive`)
  4. `AchievementStatsCard` (`GlassPanel`): ستاره‌ها، مراحل تکمیل‌شده، امتیاز و چیپ سطح زبان CEFR قابل کلیک
  5. `PlacementTestCard` (`GlassCard`، `tone="blue"`، `interactive`)
  6. `ThemeSelectionCard` (`GlassPanel`): کنترل سه‌حالته `سیستم` / `تاریک` / `روشن`
  7. `StoryVideoCard` (`GlassCard`، `tone="sky"`، `interactive`)
  8. `SupportCard` (`GlassCard`، `tone="slate"`، `interactive`)
  9. `AppleSignOutButton`: دکمه قرمز شیشه‌ای خروج از حساب، فقط برای کاربر احرازشده

## ریسک‌ها و مصالحه‌ها (Risks / Trade-offs)
- **افزایش حجم باندل از ۲۴ تصویر PNG آواتار** → ایمپورت استاتیک با مدیریت Vite و بررسی خروجی `pnpm --dir web build`.
- **تلاش برای ویرایش در حالت مهمان** → در حالت مهمان، تغییرات پروفایل سروری غیرفعال یا به ورود هدایت می‌شوند و فقط انتخاب تم به‌صورت محلی ذخیره می‌شود.
