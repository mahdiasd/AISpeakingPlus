# طراحی فنی: اسپلش، کانفیگ اولیه و اطلاعیه‌ها

## جریان اسپلش و ویدیوی معرفی
- `SplashViewModel` در `init` اینتنت `SplashIntent.CheckAuth` را اجرا می‌کند، ۱۲۰۰ میلی‌ثانیه برای نمایش برندینگ صبر می‌کند، سپس `hasSeenIntroVideoUseCase()` و `checkAuthStatusUseCase()` را صدا می‌زند.
- در `AppNavigation`، پس از اتمام یا رد کردن `IntroVideoScreen`، مقدار `SetHasSeenIntroVideoUseCase(true)` ذخیره شده و کاربر به `MainRoute` منتقل می‌شود.

## کانفیگ سرور و سلامت
- اندپوینت `/health` بدون نیاز به احراز هویت پاسخ `{"status": "UP"}` برمی‌گرداند.
- `ConfigRouting` روی مسیرهای `/api/v1/config` و `/api/v2/config` (هر دو متد `GET` و `POST`) بدنه‌ی اختیاری `ConfigRequestDto` را خوانده، در صورت وجود `firebaseToken` آن را برای تاپیک `AISpeakingPublic` ثبت می‌کند و نسخه هدف (`forceVersion = 10`, `lastVersion = 10`, `suggestVersion = 10`) را در `ConfigResponseDto` بازمی‌گرداند.

## اطلاعیه‌ها (`AnnouncementService` و `AnnouncementDialog`)
- `AnnouncementService.getActiveAnnouncement()` جدیدترین رکورد فعال (`isActive = true`) را از `AnnouncementTable` می‌خواند.
- در کلاینت، `AppNavigation` در `LaunchedEffect(Unit)` مقدار `GetActiveAnnouncementUseCase()` را بررسی کرده و در صورت وجود، `AnnouncementDialog` را نمایش می‌دهد.
- `AnnouncementDialog` رنگ و آیکون را بر اساس `type` انتخاب می‌کند و در صورت `isBlocking = true` دکمه بستن و کلیک روی پس‌زمینه (scrim) را غیرفعال می‌سازد.
