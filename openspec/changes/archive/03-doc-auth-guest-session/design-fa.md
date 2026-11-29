# طراحی فنی: احراز هویت و حالت مهمان (Auth & Guest Session)

## کلاینت (`feature/auth`)
- `LoginViewModel` وضعیت صفحه (`LoginStep`: ورود شماره یا ورود کد OTP، شمارش معکوس ارسال مجدد، خطاهای فیلد و عمومی) را در `LoginUiState` نگهداری می‌کند.
- در `init`، اگر شماره در انتظار تایید (`getPendingOtpPhone()`) وجود داشته باشد، مستقیماً مرحله `ENTER_OTP` بازیابی می‌شود.
- متد `normalizeDigits()` ارقام فارسی و عربی را به لاتین تبدیل می‌کند و `isValidIranianPhone` طول ۱۱ و پیشوند `09` را بررسی می‌نماید.
- پس از تایید موفق OTP توسط `VerifyOtpUseCase`، `SyncGuestProgressUseCase` فراخوانی شده و رویدادهای آنالیتیکس (`logLogin` / `logSignUp`) ثبت می‌شوند.

## سرور (`AuthRouting` و `AuthService`)
- `AuthService` از Redis (`RedissonClient`) برای نگهداری کد OTP (کلید با TTL برابر ۱۲۰ ثانیه)، کول‌داون ۶۰ ثانیه‌ای، شمارنده نرخ درخواست (۵ درخواست در ۱۵ دقیقه)، قفل موقت ۵ دقیقه‌ای پس از ۳ خطا (`auth:blocked:<mobile>`) و لیست سیاه توکن (`jti`) استفاده می‌کند و برای تست‌های واحد کش درون‌حافظه‌ای (`ConcurrentHashMap`) به عنوان فال‌بک دارد.
- اگر کاربر تعلیق شده باشد (`AccountSuspendedException`)، مسیرهای `/otp/verify` و `/me` کد `403 Forbidden` برمی‌گردانند.
