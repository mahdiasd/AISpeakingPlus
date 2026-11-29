# پروپوزال: مستندسازی احراز هویت و حالت مهمان (Auth & Guest Session)

## چرا (Why)

سیستم احراز هویت مبتنی بر شماره موبایل و کد یک‌بارمصرف (OTP)، مدیریت توکن JWT و همچنین تجربه کاربری بدون ثبت‌نام اولیه (Guest Mode) به همراه همگام‌سازی پیشرفت پس از ورود در کلاینت و سرور پیاده‌سازی شده است و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **ارسال و تایید کد OTP (`/api/v2/auth/otp/send` و `/api/v2/auth/otp/verify`)**: نرمال‌سازی انعطاف‌پذیر شماره موبایل (ارقام فارسی/عربی، فرمت ۱۱ رقمی `09XXXXXXXXX`)، تولید کد ۵ رقمی با اعتبار ۱۲۰ ثانیه، کول‌داون ۶۰ ثانیه‌ای، محدودیت نرخ (حداکثر ۵ پیامک در ۱۵ دقیقه)، مسدودسازی موقت ۵ دقیقه‌ای پس از ۳ تلاش ناموفق و حساب تست بایپس (`09152413498` با کد `87799`).
- **مدیریت نشست JWT و خروج (`/api/v2/auth/me` و `/api/v2/auth/logout`)**: صدور توکن JWT در زمان تایید OTP، بررسی وضعیت تعلیق کاربر و افزودن `jti` توکن به لیست سیاه Redis هنگام خروج.
- **حالت مهمان و همگام‌سازی پیشرفت**: امکان ورود به عنوان مهمان (`SkipGuestClicked`) از صفحه لاگین و فراخوانی `SyncGuestProgressUseCase` پس از احراز هویت موفق برای انتقال پیشرفت محلی به حساب اصلی.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `auth-guest-session`: احراز هویت با OTP پیامکی، صدور و ابطال JWT، محدودیت نرخ و مسدودسازی، و پشتیبانی از حالت مهمان به همراه همگام‌سازی پیشرفت.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/auth/` (`LoginViewModel`, `LoginContract`, `LoginScreen`, `AuthKoinModule`), `domain/usecase/auth/`, `domain/usecase/stage/SyncGuestProgressUseCase`
- **سرور**: `server/.../feature/user/routing/AuthRouting.kt`, `server/.../feature/user/service/AuthService.kt`, `server/.../feature/user/dto/AuthDtos.kt`
