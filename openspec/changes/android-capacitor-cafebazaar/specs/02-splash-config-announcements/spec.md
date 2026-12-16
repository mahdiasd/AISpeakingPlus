# دلتای Spec: 02-splash-config-announcements (کنترل نسخه و آپدیت مارکت در Capacitor)

## ADDED Requirements

### Requirement: بررسی نسخه و هدایت به صفحه مارکت متناظر در Capacitor
در بیلدهای مارکت اندروید (`cafebazaar` و `myket`)، صفحه اسپلش (`SplashScreen`) SHALL هنگام دریافت پاسخ `GET /api/v2/config`، عدد نسخه فعلی اپلیکیشن اندروید (`versionCode`) را با `force_version` و `suggest_version` مقایسه کند؛ در صورت اجباری بودن آپدیت (`versionCode < force_version`) ادامه مسیر را مسدود کرده و لینک صفحه اپلیکیشن در مارکت مربوطه (لینک کافه‌بازار یا مایکت) را برای کاربر باز کند.

#### Scenario: نیاز به آپدیت اجباری در نسخه اندروید کافه‌بازار یا مایکت
- **WHEN** پاسخ `/api/v2/config` مقدار `force_version` بزرگ‌تر از `versionCode` فعلی اپلیکیشن برگرداند
- **THEN** اپلیکیشن در صفحه اسپلش متوقف می‌شود، پیام آپدیت اجباری را نمایش می‌دهد و دکمه به‌روزرسانی لینک مارکت متناظر را باز می‌کند
