# دلتای Spec: 01-core-architecture (پوسته اندروید Capacitor و بیلد دو مارکته)

## ADDED Requirements

### Requirement: پوسته اندروید Capacitor با دو Flavor و حفظ هویت اپلیکیشن
کلاینت وب React (`web/apps/client-app`) SHALL یک پروژه اندروید مبتنی بر Capacitor در مسیر `web/apps/client-app/android` با دو Product Flavor (`cafebazaar` و `myket`) داشته باشد که خروجی `vite build` را به‌صورت باندل داخلی (`dist/`) روی Origin امن `https://localhost` اجرا کند. هر دو Flavor MUST با شناسه بسته `ir.aispeaking`، نسخه `versionCode >= 11` و فایل امضای `keystore.jks` موجود بیلد شوند تا به‌عنوان به‌روزرسانی مستقیم نسخه قبلی قابل نصب باشند.

#### Scenario: اجرای اپلیکیشن باندل‌شده در بیلد کافه‌بازار یا مایکت
- **WHEN** کاربر اپلیکیشن اندروید (نسخه کافه‌بازار یا مایکت) را باز می‌کند
- **THEN** Capacitor فایل‌های باندل‌شده داخل APK را از مسیر محلی روی `https://localhost` بارگذاری می‌کند و صفحه اسپلش بدون تاخیر شبکه و بدون نیاز به لود آنلاین صفحه وب نمایش داده می‌شود

### Requirement: پیکربندی چندکاناله بیلد برای مسیر پایه، آدرس سرور و CORS
اپلیکیشن وب SHALL از متغیرهای زمان بیلد (`VITE_DISTRIBUTION_CHANNEL=web|cafebazaar|myket` و `VITE_API_BASE_URL`) پشتیبانی کند تا در بیلدهای Capacitor، `base` در Vite و `basename` در `BrowserRouter` روی `/` تنظیم شوند و تمامی درخواست‌های `HttpClient` و آدرس‌های مدیا/مدل (`/api/v2/...`، `/uploads/...`، `/resources/...`، `/audio_cache/...`، `/models/stt/...`) به `VITE_API_BASE_URL` هدایت شوند. سرور Ktor نیز SHALL در تنظیمات CORS خود Origin `https://localhost` را مجاز کند.

#### Scenario: ارسال درخواست‌های API و مدیا از محیط Capacitor به سرور اصلی
- **WHEN** نسخه اندروید روی `https://localhost` در حال اجراست و کاربر وارد چت یا صفحه اصلی می‌شود
- **THEN** کلاینت درخواست‌ها را به `VITE_API_BASE_URL` ارسال می‌کند و سرور با هدرهای CORS مجاز برای `https://localhost` پاسخ `200 OK` برمی‌گرداند

### Requirement: مجوز میکروفون WebView و دانلود درون‌برنامه‌ای مدل Whistle
پوسته اندروید Capacitor SHALL علاوه بر دریافت مجوز زمان اجرای `RECORD_AUDIO` در اندروید، درخواست `PermissionRequest.RESOURCE_AUDIO_CAPTURE` را در `WebChromeClient.onPermissionRequest` تایید کند تا `getUserMedia` در محیط WebView بدون خطا کار کند. مدل تشخیص گفتار Whistle (`~18.4 MB`) SHALL به‌جای باندل شدن در APK، در اولین استفاده از `VITE_API_BASE_URL/models/stt/...` دانلود و در `Cache API` ذخیره شود.

#### Scenario: ضبط صدا با میکروفون و استفاده از Whistle در نسخه اندروید
- **WHEN** کاربر در صفحه چت نسخه اندروید دکمه ضبط صدا را می‌زند و مجوز میکروفون را تایید می‌کند
- **THEN** لایه نیتیو اندروید هم دسترسی `RECORD_AUDIO` و هم مجوز `WebChromeClient` را صادر می‌کند، مدل Whistle در صورت نبودن از سرور دانلود و کش می‌شود، و رونویسی صدا بدون خطای دسترسی انجام می‌گردد
