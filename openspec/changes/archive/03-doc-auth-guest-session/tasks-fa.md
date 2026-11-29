# وظایف پیاده‌سازی و تایید: احراز هویت و حالت مهمان

## ۱. بررسی پیاده‌سازی کلاینت
- [x] بررسی `LoginViewModel.kt`، `LoginContract.kt` و `LoginScreen.kt`
- [x] بررسی نرمال‌سازی ارقام، بازیابی شماره در انتظار OTP و `SyncGuestProgressUseCase`

## ۲. بررسی پیاده‌سازی سرور
- [x] بررسی `AuthRouting.kt` (`/api/v2/auth/otp/send`, `/otp/verify`, `/logout`, `/me`)
- [x] بررسی `AuthService.kt` (محدودیت نرخ، کول‌داون، مسدودسازی ۳ خطا، حساب تست بایپس و لیست سیاه `jti`)
