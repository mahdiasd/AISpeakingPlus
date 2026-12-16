# طراحی فنی (Design): اپلیکیشن اندروید Capacitor برای کافه‌بازار و مایکت

## ۱. زمینه و محدودیت‌ها (Context)

مطابق [proposal.md](proposal.md)، هدف جایگزینی پوسته Compose/KMP در اندروید با **Capacitor** روی کد فعلی React (`web/apps/client-app`) است. از بررسی مخزن نکات کلیدی زیر مشخص است:
- کلید امضای انتشار (`keystore.jks` و `keystore.properties`) در ریشه مخزن قرار دارد (`applicationId = "ir.aispeaking"`, نسخه فعلی `versionCode = 10`).
- فایل `androidApp/google-services.json` و پیاده‌سازی‌های تست‌شده [`BazaarBillingDriver.kt`](../../../androidApp/src/main/kotlin/ir/aispeaking/androidApp/payment/BazaarBillingDriver.kt) و [`MyketBillingDriver.kt`](../../../androidApp/src/main/kotlin/ir/aispeaking/androidApp/payment/myket/MyketBillingDriver.kt) آماده هستند.
- بک‌اند Ktor در `subscriptionRouting.kt` و `MarketVerificationService.kt` از هر دو مارکت `CAFE_BAZAAR` (با `dynamicDiscountToken`) و `MYKET` (با `bonusDays`) پشتیبانی می‌کند.
- کلاینت وب فعلاً با `base: '/app/'`، `BrowserRouter basename="/app"` و `HttpClient({ baseUrl: '' })` ساخته شده و برای STT درون‌دستگاهی از `OnDeviceSttClient` (دانلود به `Cache API` + Web Worker با `Blob` URL) استفاده می‌کند.

---

## ۲. اهداف و غیرهدف‌ها (Goals / Non-Goals)

**اهداف:**
- تولید دو خروجی امضاشده و قابل انتشار برای **کافه‌بازار** و **مایکت** از یک پروژه واحد Capacitor و همان کد React.
- جداسازی کامل درگاه پرداخت بر اساس کانال بیلد (نبود هرگونه ردپای زرین‌پال در بیلدهای مارکت).
- کارکرد پایدار ضبط صدا (`getUserMedia` + Whistle)، پوش نوتیفیکیشن (FCM نیتیو) و یادآور روزانه لایتنر (Local Notifications) در WebView اندروید.
- انتقال دارایی‌ها و حذف تمیز `androidApp/` در پایان کار.

**غیرهدف‌ها:**
- تغییر جریان منطقی مکالمه، لایتنر، پروفایل یا بک‌اند (به جز باز کردن CORS در سرور).
- حذف سایر ماژول‌های KMP (`sharedUI`، `feature/*`، `iosApp` و...) در این تغییر.

---

## ۳. تصمیم‌های معماری (Decisions)

### الف) ساختار بیلد چندکاناله در `client-app`
- **تصمیم:** استفاده از متغیرهای محیطی زمان بیلد (`VITE_DISTRIBUTION_CHANNEL=web|cafebazaar|myket` و `VITE_API_BASE_URL`) در Vite و DI کانتینر.
- **چرا:** در وب سایت، فایل‌ها روی `/app/` سرو می‌شوند و درخواست‌ها نسبی هستند؛ اما در Capacitor، فایل‌ها از `https://localhost/` لود می‌شوند و باید `base` و `basename` روتر روی `/` باشند و تمام مسیرهای API و مدیا (`/api/v2/...`، `/uploads/...`، `/resources/...`، `/audio_cache/...`، `/models/stt/...`) به `VITE_API_BASE_URL` متصل شوند.
- **جایگزین بررسی‌شده:** استفاده از `server.url` در Capacitor (لود مستقیم سایت) که به دلیل ریسک رد شدن به‌عنوان WebView Wrapper و کندی صفحه سفید اولیه کنار گذاشته شد.

### ب) الگوی `BillingGateway` در React و پلاگین واحد `MarketBillingPlugin.kt` در اندروید
- **تصمیم:** تعریف یک اینترفیس واحد `BillingGateway` در `@aispeaking/domain` (یا لایه پرداخت `client-app`) و تزریق پیاده‌سازی متناسب با `VITE_DISTRIBUTION_CHANNEL` در `container.ts`:
  - `web`: `DirectWebBillingGateway` (زرین‌پال فعلی)
  - `cafebazaar` / `myket`: `CapacitorMarketBillingGateway` که پلاگین کاستوم `MarketBilling` را صدا می‌زند و نتیجه (`purchaseToken`, `orderId`, `sku`) را به `POST /api/v2/subscriptions/verify-market-purchase` می‌فرستد.
- **در سمت اندروید:** با تعریف دو `productFlavors` (`cafebazaar` و `myket`) در `android/app/build.gradle`:
  - مقدار `BuildConfig.MARKET` در هر Flavor ست می‌شود (`CAFE_BAZAAR` یا `MYKET`).
  - در پلاگین `MarketBillingPlugin.kt` بر اساس Flavor، یا `BazaarBillingDriver` (Poolakey) اجرا می‌شود یا `MyketBillingDriver` (AIDL). همچنین در `cafebazaar` نیازی به اضافه شدن `<queries>` مایکت نیست و برعکس.

### پ) مجوز میکروفون WebView و دکمه Back اندروید
- **تصمیم:** در `MainActivity.kt` (ارث‌بری از `BridgeActivity` در Capacitor):
  - پیش از یا هم‌زمان با `onPermissionRequest` از `WebChromeClient`، دسترسی نیتیو `Manifest.permission.RECORD_AUDIO` با `ActivityResultContracts.RequestPermission` بررسی/درخواست می‌شود و در صورت تایید، `request.grant(request.resources)` برای `RESOURCE_AUDIO_CAPTURE` فراخوانی می‌گردد.
  - مدیریت دکمه سخت‌افزاری Back با `@capacitor/app` در سطح React Router انجام می‌شود تا در دیالوگ‌ها یا صفحات میانی اپ بسته نشود.

### ت) اعلان‌ها (FCM نیتیو + Local Notifications)
- **تصمیم:** ساخت یک انتزاع `PushNotificationBridge` در `client-app`:
  - در وب: رفتار فعلی `fcmClient.ts` + `sw.js`.
  - در Capacitor: استفاده از `@capacitor/push-notifications` برای ثبت توکن FCM نیتیو با `platform = "ANDROID"` و استفاده از `@capacitor/local-notifications` هنگام ذخیره/تغییر یادآور در `ReminderSheet` تا اعلان روزانه حتی در حالت بسته بودن اپ اجرا شود.

### ث) CORS در سرور Ktor
- **تصمیم:** در تنظیمات CORS سرور (`server/`), Origin `https://localhost` اضافه می‌شود (با حفظ `allowCredentials` و هدرهای `Authorization`, `Content-Type`).

---

## ۴. ریسک‌ها و راه‌حل‌ها (Risks / Trade-offs)

- **[ریسک] فراموش شدن تنظیم `VITE_DISTRIBUTION_CHANNEL` در بیلد دستی و رفتن زرین‌پال داخل APK:**
  → **راه‌حل:** تعریف اسکریپت‌های اختصاصی در `web/apps/client-app/package.json` (`build:cafebazaar` و `build:myket` + `cap sync`) و بررسی در تست واحد که در کانال‌های مارکت هیچ ارجاعی به `direct-checkout` صدا زده نشود.
- **[ریسک] مصرف حافظه یا تاخیر Whistle WASM در WebView دستگاه‌های میان‌رده:**
  → **راه‌حل:** تست اجباری روی گوشی واقعی اندروید در گام تایید؛ در صورت نیاز تنظیم `android:largeHeap="true"` در `AndroidManifest.xml`.
- **[ریسک] عدم تطابق امضای APK با نسخه قبلی کافه‌بازار/مایکت:**
  → **راه‌حل:** خواندن مستقیم `../../keystore.properties` و `../../keystore.jks` در `android/app/build.gradle` و تنظیم `versionCode >= 11` و `applicationId = "ir.aispeaking"`.

---

## ۵. نقشه مهاجرت و پاک‌سازی (Migration Plan)

1. پیاده‌سازی تغییرات وب + Capacitor + پلاگین پرداخت + CORS سرور.
2. تولید APK امضاشده برای هر دو Flavor (`cafebazaar` و `myket`) و تست End-to-End روی گوشی واقعی (شامل میکروفون، چت، خرید تست کافه‌بازار/مایکت، نوتیفیکیشن).
3. پس از تایید کامل بیلد و تست، حذف پوشه `androidApp/` و حذف `include(":androidApp")` از `settings.gradle.kts`.
