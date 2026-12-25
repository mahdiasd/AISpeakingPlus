# Proposal

## Why

در پیکربندی فعلی بیلدهای اندروید Capacitor (`cafebazaar` و `myket` در `web/apps/client-app/android/app/build.gradle` با `versionCode 12` و `versionName "2.0.1"`)، خروجی `dist/` به‌صورت استاتیک داخل فایل APK/AAB بسته‌بندی و روی `https://localhost` (`webDir: 'dist'`) اجرا می‌شود. به همین دلیل حتی برای تغییرات کوچک و صرفاً React (رفع باگ UI، بهبود متن، تغییر جریان صفحه یا پچ‌های فوری)، تیم مجبور است کل APK/AAB را دوباره بیلد بگیرد، امضا کند و چرخه بررسی و انتشار در کافه‌بازار و مایکت را طی کند.

این تغییر یک سازوکار **به‌روزرسانی زنده سلف‌هاست (Self-Hosted OTA Live Update)** را با حفظ کامل عملکرد استارت‌آپ (اجرای لوکال و آفلاین بدون افت سرعت) به پروژه اضافه می‌کند تا تغییرات React بدون نیاز به انتشار مجدد در مارکت، با امنیت یکپارچگی فایل و بازگشت خودکار در صورت خطا (Rollback)، به کاربران برسد.

## What Changes

- افزودن پلاگین `@capgo/capacitor-updater` (`^9.1.9`، سازگار با `@capacitor/core: ^9.2.0`) به `@aispeaking/client-app` برای مدیریت دانلود، راستی‌آزمایی و جابه‌جایی باندل وب در لایه نیتیو اندروید.
- پیاده‌سازی جریان **بدون افت پرفورمنس**:
  - بررسی نسخه جدید پس از مانت شدن اولیه اپ (بدون مسدود کردن `SplashScreen` یا `/api/v2/config`) با محدودیت زمانی (Cooldown) هنگام بازگشت اپ به پیش‌زمینه.
  - دانلود بی‌صدا در پس‌زمینه و اعمال در **اجرای سرد بعدی (Next Cold Launch)** برای آپدیت‌های عادی.
  - نمایش دیالوگ اجباری (غیرقابل بستن) و اعمال فوری فقط برای هات‌فیکس‌های بحرانی (`mandatory: true`).
  - بازگشت خودکار (Automatic Rollback) به باندل سالم قبلی یا باندل پیش‌فرض داخل APK در صورت عدم فراخوانی `notifyAppReady()` در بازه زمانی نیتیو.
- افزودن کنترل نسخه و سرویس مدیریت OTA در بک‌اند Ktor:
  - اندپوینت عمومی `GET /api/v2/ota/latest` با کش Redis (زمان پاسخ زیر ۱۰ میلی‌ثانیه در حالت Cache Hit) و مستندسازی کامل OpenAPI 3.0.3.
  - اندپوینت‌های ادمین تحت احراز هویت `ADMIN_JWT_NAME` برای لیست، انتشار، فعال‌سازی و غیرفعال‌سازی نسخه‌های OTA همراه با ثبت در `AuditLogService` و ابطال فوری کش Redis.
  - جداسازی کامل کانال‌های `cafebazaar` و `myket` و اعمال قفل سازگاری با نسخه نیتیو (`minNativeVersionCode` و `maxNativeVersionCode`).
- افزودن پیکربندی سرو استاتیک فایل‌های `.zip` روی Nginx (`/ota/`) و اسکریپت CLI انتشار/بازگشت نسخه (`scripts/deploy-ota.sh`).
- **خارج از محدوده (Out of Scope):**
  - ساخت رابط کاربری مدیریت OTA در پنل `admin-web` (به فاز بعدی موکول می‌شود).
  - پلتفرم iOS و کانال وب/PWA (در کانال `web` سیستم OTA کاملاً غیرفعال است).
  - امضای دیجیتال نامتقارن (RSA/Ed25519 Code Signing)؛ در این فاز، ترکیب HTTPS + بررسی هش SHA-256 + Rollback خودکار مبنا است.

## Capabilities

### New Capabilities
- `capacitor-ota-live-update`: به‌روزرسانی زنده سلف‌هاست باندل React برای بیلدهای اندروید Capacitor (`cafebazaar` و `myket`) شامل دانلود پس‌زمینه، فعال‌سازی در اجرای بعدی، حالت اجباری (Force OTA)، بررسی SHA-256، سازگاری نسخه نیتیو، Rollback خودکار، APIهای عمومی و ادمین با کش Redis و اسکریپت انتشار/Rollback.

### Modified Capabilities
<!-- تغییری در الزامات specهای موجود ایجاد نمی‌شود. -->

## Impact

- **کلاینت (`web/apps/client-app/`):**
  - `package.json`، `capacitor.config.ts`، `vite.config.ts`
  - `src/native/otaUpdater.ts` (جدید)، `src/components/MandatoryOtaDialog.tsx` (جدید)
  - `src/main.tsx` و `src/App.tsx`
- **بک‌اند (`server/`):**
  - ماژول جدید `server/src/main/kotlin/ir/speaking/feature/ota/` (`db`, `dto`, `repository`, `service`, `routing`)
  - سیم‌کشی جدول جدید در `ir/speaking/core/Databases.kt`، روت‌ها در `ir/speaking/core/Routing.kt` و DI در `ir/speaking/di/`
- **زیرساخت و دیپلوی:**
  - تنظیم مسیر استاتیک `/ota/` در Nginx (`/var/www/aispeaking.ir/html/ota/`)
  - اسکریپت جدید `scripts/deploy-ota.sh` برای بیلد ایزوله کانال، فشرده‌سازی، محاسبه SHA-256، آپلود، انتشار و Rollback
- **امنیت و سازگاری:**
  - هیچ تغییری در جریان احراز هویت کاربران، پرداخت درون‌برنامه‌ای Poolakey/AIDL یا رفتار کانال وب (`/app/`) ایجاد نمی‌شود.
  - هنگام انتشار نسخه جدید APK در کافه‌بازار یا مایکت، فعال بودن `resetWhenUpdate: true` تضمین می‌کند باندل‌های قدیمی OTA روی APK جدید اعمال نشوند.
