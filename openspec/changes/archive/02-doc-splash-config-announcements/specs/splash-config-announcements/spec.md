# Spec Delta: اسپلش، کانفیگ اولیه و اطلاعیه‌ها (Splash, Config & Announcements)

## Purpose

تعریف رفتار صفحه اسپلش، بررسی سلامت و پیکربندی اولیه سرور (نسخه اجباری و ثبت توکن پوش)، نمایش ویدیوی معرفی اولیه (Onboarding) و نمایش اطلاعیه‌های سراسری در اپلیکیشن.

## ADDED Requirements

### Requirement: Splash Initialization and Routing
The system SHALL display branding in `SplashScreen`, evaluate `HasSeenIntroVideoUseCase` and `CheckAuthStatusUseCase` after an initial delay, and navigate to `IntroVideoRoute` (for first-time users) or `MainRoute` (for returning users), supporting retry on failure.

#### Scenario: ورود کاربر جدید برای اولین بار
- **WHEN** اپلیکیشن در صفحه اسپلش باز می‌شود و کاربر هنوز ویدیوی معرفی را ندیده است (`hasSeenIntro == false`)
- **THEN** سیستم پس از بررسی وضعیت، کاربر را به `IntroVideoRoute` هدایت می‌کند

#### Scenario: خطای ارتباط با سرور در اسپلش
- **WHEN** بررسی وضعیت اولیه با خطا مواجه شود
- **THEN** سیستم پیام خطا را در `SplashUiState` نمایش داده و امکان ارسال `SplashIntent.Retry` را فراهم می‌کند

### Requirement: Server Health and App Config Endpoint
The server SHALL expose `/health` for unauthenticated liveness checks and `/api/v1/config` and `/api/v2/config` (GET/POST) returning `ConfigResponseDto` (`update`, `welcomeMessage`, `tokenAlive`) while optionally registering a provided `firebaseToken`.

#### Scenario: دریافت تنظیمات نسخه و ثبت توکن دستگاه
- **WHEN** کلاینت درخواست `POST /api/v2/config` را همراه با اطلاعات دستگاه یا `firebaseToken` ارسال کند
- **THEN** سرور در صورت وجود توکن آن را در `DeviceTokenService` ثبت کرده و شیء `UpdateResponseDto` (`forceVersion`, `lastVersion`, `suggestVersion`, `link`, `message`) را برمی‌گرداند

### Requirement: Active Broadcast Announcement Display and Suppression
The system SHALL fetch the latest active announcement from `/api/announcements/active` on app startup, render `AnnouncementDialog` styled by `type` (`INFO`, `WARNING`, `ERROR`, `SUCCESS`), enforce `isBlocking`, and allow 24-hour suppression for non-blocking announcements.

#### Scenario: نمایش اطلاعیه غیرمسدودکننده با امکان عدم نمایش ۲۴ ساعته
- **WHEN** سرور یک اطلاعیه فعال با `isBlocking = false` برگرداند و کاربر تیک «عدم نمایش به مدت ۲۴ ساعت» را فعال کرده و دیالوگ را ببندد
- **THEN** دیالوگ بسته شده و `SuppressAnnouncementUseCase` از نمایش مجدد آن به مدت ۲۴ ساعت جلوگیری می‌کند

#### Scenario: اجرای اکشن دکمه‌های اطلاعیه
- **WHEN** کاربر روی دکمه اصلی یا فرعی اطلاعیه با اکشن `OPEN_URL`، `NAVIGATE`، `RELOAD`، `EXIT_APP` یا `CLOSE` کلیک کند
- **THEN** `AppNavigation` اکشن متناظر (باز کردن لینک، ناوبری به `subscription`/`profile`/`stages`/`leitner`، بارگذاری مجدد اطلاعیه یا خروج) را اجرا می‌کند
