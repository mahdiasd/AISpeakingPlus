# پروپوزال: مستندسازی اسپلش، کانفیگ اولیه و اطلاعیه‌ها (Splash, Config & Announcements)

## چرا (Why)

جریان ورود کاربر به اپلیکیشن (بررسی وضعیت احراز هویت، نمایش ویدیوی معرفی اولیه، دریافت تنظیمات اجباری به‌روزرسانی و نمایش اطلاعیه‌های سراسری) در کلاینت و سرور پیاده‌سازی شده است، اما مشخصات رفتاری آن در OpenSpec ثبت نشده بود.

## چه چیزهایی مستند می‌شود (What Changes)

- **صفحه اسپلش (`feature/splash`)**: نمایش برندینگ (حداقل تاخیر ۱۲۰۰ میلی‌ثانیه)، بررسی وضعیت ویدیوی معرفی (`HasSeenIntroVideoUseCase`) و وضعیت احراز هویت (`CheckAuthStatusUseCase`) و هدایت به `IntroVideoRoute` یا `MainRoute` به همراه امکان تلاش مجدد (`SplashIntent.Retry`) در صورت خطا.
- **کانفیگ اولیه و سلامت سرور (`/health`, `/api/v1/config`, `/api/v2/config`)**: دریافت نسخه پیشنهادی/اجباری (`UpdateResponseDto`: `forceVersion`, `lastVersion`, `suggestVersion`, `link`, `message`) و ثبت اختیاری توکن پوش (`firebaseToken`) در `DeviceTokenService`.
- **اطلاعیه‌های سراسری (`/api/announcements/active` و `AnnouncementDialog`)**: دریافت فعال‌ترین اطلاعیه از `AnnouncementTable`، نمایش دیالوگ با انواع `INFO` / `WARNING` / `ERROR` / `SUCCESS`، پشتیبانی از حالت مسدودکننده (`isBlocking`)، گزینه «عدم نمایش به مدت ۲۴ ساعت» (`SuppressAnnouncementUseCase`) و اجرای اکشن‌های دکمه (`OPEN_URL`, `NAVIGATE`, `RELOAD`, `EXIT_APP`, `CLOSE`).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `splash-config-announcements`: جریان اسپلش، بررسی سلامت و کانفیگ نسخه برنامه، نمایش ویدیوی معرفی اولیه و مدیریت اطلاعیه‌های سراسری.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/splash/` (`SplashViewModel`, `SplashContract`, `SplashScreen`), `navigation/AppNavigation.kt`, `sharedUI/.../AnnouncementDialog.kt`
- **سرور**: `server/.../core/Routing.kt` (`/health`), `server/.../feature/config/`, `server/.../feature/announcement/`
