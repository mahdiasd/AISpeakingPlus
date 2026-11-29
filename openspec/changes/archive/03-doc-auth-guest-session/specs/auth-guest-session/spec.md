# Spec Delta: احراز هویت و حالت مهمان (Auth & Guest Session)

## Purpose

تعریف رفتار ورود و ثبت‌نام با شماره موبایل و کد OTP، صدور و ابطال توکن JWT، اعمال محدودیت‌های امنیتی، و پشتیبانی از نشست مهمان به همراه همگام‌سازی پیشرفت محلی پس از ورود.

## ADDED Requirements

### Requirement: Resilient Mobile and OTP Normalization
The system SHALL normalize Persian and Arabic digits (`۰-۹`, `٠-٩`) to Latin digits and accept `09XXXXXXXXX` 11-digit Iranian mobile numbers across JSON, form-urlencoded, raw body, and query parameters on `/api/v2/auth/otp/send` and `/api/v2/auth/otp/verify`.

#### Scenario: ورود شماره موبایل با ارقام فارسی در کلاینت و سرور
- **WHEN** کاربر شماره موبایل خود را با ارقام فارسی (`۰۹۱۲۳۴۵۶۷۸۹`) وارد کرده و درخواست ارسال کد دهد
- **THEN** سیستم ارقام را به انگلیسی تبدیل کرده، فرمت ۱۱ رقمی با پیش‌شماره `09` را تایید کرده و کد ۵ رقمی ارسال می‌کند

### Requirement: OTP Rate Limiting, Cooldown, and Brute-Force Protection
The server SHALL enforce a 60-second cooldown between OTP sends, a 120-second OTP TTL, a rate limit of 5 requests per 15 minutes, and a 5-minute temporary block after 3 failed verification attempts, while allowing the configured test bypass account (`09152413498` / `87799`).

#### Scenario: ارسال مجدد کد قبل از پایان کول‌داون ۶۰ ثانیه‌ای
- **WHEN** کاربر کمتر از ۶۰ ثانیه پس از دریافت کد، دوباره درخواست `/api/v2/auth/otp/send` ارسال کند
- **THEN** سرور درخواست را با کد `429 Too Many Requests` و پیام انتظار رد می‌کند

#### Scenario: تایید موفق با کد تست یا کد پیامک‌شده
- **WHEN** کاربر شماره `09152413498` و کد `87799` (یا کد معتبر ذخیره‌شده در Redis) را به `/api/v2/auth/otp/verify` ارسال کند
- **THEN** سرور کاربر را ایجاد یا بازیابی کرده و پاسخ `AuthResponse` شامل توکن JWT را برمی‌گرداند

### Requirement: JWT Session Retrieval and Logout Blacklisting
The server SHALL return the authenticated user profile on `GET /api/v2/auth/me` (rejecting suspended users with `403 Forbidden`) and blacklist the current token's `jti` in Redis on `POST /api/v2/auth/logout`.

#### Scenario: خروج از حساب و ابطال توکن فعلی
- **WHEN** کاربر احراز هویت‌شده درخواست `POST /api/v2/auth/logout` ارسال کند
- **THEN** سرور شناسه `jti` توکن را تا زمان انقضای باقی‌مانده در لیست سیاه Redis ثبت کرده و پاسخ موفقیت‌آمیز برمی‌گرداند

### Requirement: Guest Mode Entry and Progress Synchronization
The client SHALL allow users to skip login as a guest via `LoginIntent.SkipGuestClicked` and SHALL invoke `SyncGuestProgressUseCase` upon successful OTP authentication to synchronize local guest progress with the authenticated account.

#### Scenario: ادامه به عنوان مهمان و همگام‌سازی بعدی پس از ورود
- **WHEN** کاربر در صفحه ورود گزینه مهمان را انتخاب کند و سپس در آینده با شماره موبایل وارد شود
- **THEN** کاربر بدون ثبت‌نام وارد `MainRoute` می‌شود و پس از ورود موفق، پیشرفت محلی او با حساب کاربری همگام‌سازی می‌گردد
