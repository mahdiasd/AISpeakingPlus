# Design

## Context

برای انگیزه و دامنه کلی به `proposal.md` مراجعه کنید. وضعیت فعلی مخزن:
- کلاینت اندروید Capacitor در `web/apps/client-app/` با دو Flavor (`cafebazaar` و `myket`)، `applicationId = "ir.aispeaking"`، `versionCode 12` و `versionName "2.0.1"` تنظیم شده است و از `webDir: 'dist'` روی `https://localhost` اجرا می‌شود.
- بک‌اند Ktor در `server/src/main/kotlin/ir/speaking/` از JetBrains Exposed + PostgreSQL، Redis، Koin DI و احراز هویت `ADMIN_JWT_NAME` استفاده می‌کند. الگوی فعلی پیکربندی نسخه اپ در `feature/config/` (`AppVersionConfigTable`، `AdminConfigRouting.kt` با `AuditLogService`) قرار دارد.
- سرو استاتیک وب توسط Nginx در مسیر `/var/www/aispeaking.ir/html/` انجام می‌شود.

## Goals / Non-Goals

**Goals:**
- حفظ کامل سرعت استارت‌آپ فعلی (صفر درخواست مسدودکننده روی مسیر `SplashScreen`).
- جداسازی کامل کانال‌های `cafebazaar` و `myket` و عدم تاثیر بر بیلد `web`.
- پشتیبانی از بازگشت خودکار در صورت خرابی باندل و Rollback دستی فوری از طریق CLI/API ادمین.
- بازنشانی خودکار باندل OTA پس از آپدیت APK از مارکت (`resetWhenUpdate: true`).

**Non-Goals:**
- رابط کاربری مدیریت OTA در `admin-web` (در فاز بعدی اضافه خواهد شد).
- امضای دیجیتال نامتقارن (RSA/Ed25519) در این فاز.
- آپدیت خودکار کدهای نیتیو اندروید، پلاگین‌های Capacitor یا مجوزهای `AndroidManifest.xml`.

## Decisions

### 1. انتخاب `@capgo/capacitor-updater` (`^9.1.9`) در حالت دستی (`autoUpdate: false`)
- **دلیل:** به‌طور مستقیم با `@capacitor/core: ^9.0.0` پروژه سازگار است، از `notifyAppReady()`، بررسی هش `checksum` (SHA-256)، `next()` (اعمال در اجرای بعدی)، `set()` (اعمال فوری) و `resetWhenUpdate: true` پشتیبانی می‌کند و هیچ وابستگی اجباری به سرویس ابری ندارد.
- **گزینه‌های ردشده:**
  - `server.url` مستقیم در `capacitor.config.ts`: به اینترنت وابسته است، سرعت لود اولیه را کاهش می‌دهد و کارکرد آفلاین را از بین می‌برد.
  - نوشتن پلاگین نیتیو اختصاصی برای مدیریت WebView Base Path و Rollback: ریسک بالای باگ نیتیو و هزینه نگهداری زیاد.

### 2. ساختار کلاینت (`web/apps/client-app/`)
- `package.json`: افزودن `@capgo/capacitor-updater` (`^9.1.9`).
- `capacitor.config.ts`:
  ```ts
  CapacitorUpdater: {
    autoUpdate: false,
    resetWhenUpdate: true,
    appReadyTimeout: 10000,
  }
  ```
- `vite.config.ts`: پشتیبانی از `VITE_OTA_BUNDLE_VERSION` و غیرفعال‌سازی sourcemap برای بیلدهای OTA تا حجم zip حداقل بماند.
- `src/native/otaUpdater.ts` (جدید):
  - گارد سخت `if (!isCapacitorDistribution()) return;` تا در کانال `web` هیچ کد OTA اجرا نشود.
  - `notifyOtaAppReady()`: فراخوانی فوری در `src/main.tsx` (یا ابتدای بوت) برای جلوگیری از Rollback کاذب.
  - خواندن پویای `versionCode` نیتیو از `App.getInfo().build` (`@capacitor/app`) با Fallback به `getAndroidVersionCode()`.
  - `checkAndStageOtaUpdate()`: فراخوانی تاخیردار (مثلاً ۲ ثانیه پس از مانت `App`) و همچنین در `appStateChange` با Cooldown پانزده دقیقه‌ای؛ مقایسه نسخه و فراخوانی `CapacitorUpdater.download({ url, version, checksum })`.
  - اگر `mandatory === false`: فراخوانی `CapacitorUpdater.next({ id: bundle.id })` تا در اجرای سرد بعدی اعمال شود.
  - اگر `mandatory === true`: انتشار رویداد برای نمایش `MandatoryOtaDialog.tsx` و فراخوانی `CapacitorUpdater.set({ id: bundle.id })` فقط پس از تایید کاربر.
- `src/components/MandatoryOtaDialog.tsx` (جدید): دیالوگ شیشه‌ای RTL فارسی غیرقابل بستن (`dir="rtl"`) فقط برای `mandatory: true`.
- `src/main.tsx` و `src/App.tsx`: فراخوانی `notifyOtaAppReady()` در بوت و مانت کردن `OtaUpdateManager` + `MandatoryOtaDialog`.

### 3. ساختار بک‌اند Ktor (`server/src/main/kotlin/ir/speaking/feature/ota/`)
- `db/OtaReleasesTable.kt`: جدول `ota_releases` در PostgreSQL (ثبت در `ir/speaking/core/Databases.kt`):
  - `id` (PK)، `channel` (`cafebazaar` | `myket`)، `version` (varchar)، `url` (text)، `checksum` (varchar 64)، `sizeBytes` (long)، `minNativeVersionCode` (int)، `maxNativeVersionCode` (int nullable)، `mandatory` (bool)، `releaseNotes` (text nullable)، `isActive` (bool)، `createdAt`، `updatedAt`.
  - ایندکس ترکیبی روی `(channel, is_active, created_at)`.
- `dto/OtaDtos.kt`: `OtaCheckResponseDto`، `OtaReleasePublicDto`، `OtaReleaseAdminDto`، `CreateOtaReleaseRequest`.
- `repository/OtaReleaseRepository.kt`: تمام کوئری‌ها روی `Dispatchers.IO` و فعال‌سازی/غیرفعال‌سازی به‌صورت تراکنشی.
- `service/OtaReleaseService.kt`:
  - کش Redis با کلید `ota:active:<channel>` (TTL مثلاً ۵ دقیقه یا بدون انقضای کوتاه با ابطال فوری هنگام نوشتن).
  - اعتبارسنجی ورودی: کانال معتبر (`cafebazaar` | `myket`)، آدرس `https://`، هش SHA-256 شصت‌وچهار کاراکتری هگز، `minNativeVersionCode >= 1` و `maxNativeVersionCode >= minNativeVersionCode`.
  - فیلتر سازگاری نسخه نیتیو در حافظه روی داده کش‌شده تا پاسخ `GET /api/v2/ota/latest` زیر ۱۰ میلی‌ثانیه بماند.
- `routing/OtaRouting.kt`: اندپوینت عمومی `GET /api/v2/ota/latest` با بلوک `.describe { ... }` سازگار با OpenAPI 3.0.3.
- `routing/AdminOtaRouting.kt`: اندپوینت‌های ادمین تحت `ADMIN_JWT_NAME` (`GET /api/admin/ota/releases`، `POST /api/admin/ota/releases`، `POST /api/admin/ota/releases/{id}/activate`، `POST /api/admin/ota/releases/{id}/deactivate`) همراه با ثبت رویداد در `AuditLogService` (`OTA_RELEASE_PUBLISH`، `OTA_RELEASE_ACTIVATE`، `OTA_RELEASE_DEACTIVATE`) و `.describe { ... }`.
- سیم‌کشی روت‌ها در `ir/speaking/core/Routing.kt` و DI در `ir/speaking/di/`.

### 4. زیرساخت Nginx و اسکریپت `scripts/deploy-ota.sh`
- مسیر Nginx:
  ```nginx
  location /ota/ {
      alias /var/www/aispeaking.ir/html/ota/;
      autoindex off;
      add_header Cache-Control "public, max-age=31536000, immutable";
  }
  ```
- اسکریپت `scripts/deploy-ota.sh`:
  - دریافت `--channel (cafebazaar|myket)`، `--version`، `--min-native`، اختیاری `--max-native`، `--mandatory`، `--notes`، و فلگ‌های عملیاتی `--rollback <id>` و `--deactivate <id>`.
  - اجرای `vite build` با `VITE_DISTRIBUTION_CHANNEL` مربوطه و بدون sourcemap، ساخت `.zip` طوری که `index.html` در ریشه فایل باشد، محاسبه SHA-256 و حجم فایل، آپلود با `rsync` به `/var/www/aispeaking.ir/html/ota/<channel>/<version>.zip` و ثبت نسخه در API ادمین.

## Risks / Trade-offs

- **[Risk] دانلود باندل جدید در شبکه ضعیف موبایل** → **Mitigation:** دانلود روی ترد پس‌زمینه نیتیو انجام می‌شود و هیچ مسیر UI یا اسپلشی را مسدود نمی‌کند؛ در صورت خطا یا Timeout، باندل فعلی دست‌نخورده باقی می‌ماند.
- **[Risk] انتشار باندل معیوب و کرش در هنگام استارت‌آپ** → **Mitigation:** مکانیزم `appReadyTimeout: 10000` در `@capgo/capacitor-updater` باعث Rollback خودکار به نسخه سالم قبلی یا باندل داخل APK می‌شود.
- **[Risk] ماندن باندل قدیمی OTA بعد از آپدیت APK از کافه‌بازار یا مایکت** → **Mitigation:** فعال بودن `resetWhenUpdate: true` در `capacitor.config.ts` به‌طور خودکار باندل‌های قدیمی را هنگام ارتقای `versionCode` نیتیو پاک می‌کند.
- **[Risk] تداخل تنظیمات `cafebazaar` و `myket` (پرداخت Poolakey در برابر AIDL)** → **Mitigation:** بیلد، مسیر آپلود Nginx (`/ota/<channel>/`)، کش Redis و کوئری API همگی بر اساس `channel` کاملاً ایزوله هستند.

## Migration Plan

1. دیپلوی بک‌اند Ktor (ساخت جدول `ota_releases` در دیتابیس) و افزودن بلوک `location /ota/` در Nginx بدون تاثیر روی اپ‌های فعلی.
2. افزودن `@capgo/capacitor-updater` و کد کلاینت و انتشار یک نسخه پایه APK/AAB جدید در کافه‌بازار و مایکت (`versionCode` بعدی).
3. از آن نسخه به بعد، تغییرات صرفاً React با `scripts/deploy-ota.sh` منتشر می‌شوند.
4. در صورت بروز مشکل در یک نسخه OTA: اجرای `scripts/deploy-ota.sh --rollback <previous-id>` یا `--deactivate <id>` که کش Redis را فوراً ابطال می‌کند.
