# فهرست تسک‌ها: اپلیکیشن اندروید کافه‌بازار و مایکت (React + Capacitor)

## ۱. آماده‌سازی کلاینت وب برای بیلد چندکاناله (`web/apps/client-app` و پکیج‌ها)

- [x] 1.1 افزودن پشتیبانی از `VITE_DISTRIBUTION_CHANNEL` (`web | cafebazaar | myket`) و `VITE_API_BASE_URL` در `vite.config.ts` (`base: '/'` برای موبایل و `/app/` برای وب) و `App.tsx` (`BrowserRouter basename`). تایید با اجرای `pnpm --dir web typecheck` و بررسی خروجی بیلد برای هر دو حالت.
- [x] 1.2 به‌روزرسانی `container.ts`، `OnDeviceSttClient` و آدرس‌دهی مدیا (`/uploads`، `/resources`، `/audio_cache`، `/models/stt`) برای استفاده از `VITE_API_BASE_URL` هنگام اجرا در Capacitor. تایید با تست واحد `HttpClient` و `OnDeviceSttClient`.
- [x] 1.3 افزودن انتزاع `BillingGateway` در `@aispeaking/domain` و `useSubscriptionController.ts` جهت جداسازی کامل `DIRECT_WEB` (زرین‌پال) از کانال‌های `CAFE_BAZAAR` و `MYKET` (شامل ارسال `market` در `validate-promo`، نمایش `bonusDays`/`userMessage` برای مایکت و مسدود کردن کامل زرین‌پال در بیلد مارکت‌ها). تایید با تست‌های جدید در `useSubscriptionController.test.ts`.
- [x] 1.4 افزودن بررسی نسخه آپدیت اندروید در `useSplashController.ts` و دیالوگ اسپلش (مقایسه `versionCode` با `force_version` / `suggest_version` و باز کردن لینک کافه‌بازار/مایکت از طریق `@capacitor/browser`). تایید با تست واحد کنترلر اسپلش.

## ۲. راه‌اندازی پروژه اندروید Capacitor و مجوزهای نیتیو

- [x] 2.1 نصب پکیج‌های `@capacitor/core`، `@capacitor/cli`، `@capacitor/android`، `@capacitor/app`، `@capacitor/browser`، `@capacitor/push-notifications` و `@capacitor/local-notifications` در `web/apps/client-app` و ایجاد پروژه اندروید در `web/apps/client-app/android` با `appId: "ir.aispeaking"`. تایید با همگام‌سازی موفق `npx cap sync android`.
- [x] 2.2 پیکربندی `android/app/build.gradle` با `versionCode >= 11`، دو Product Flavor (`cafebazaar` و `myket`)، اتصال به `keystore.properties` / `keystore.jks` ریشه مخزن و انتقال `google-services.json` و آیکون‌های `mipmap-*` از `androidApp/`. تایید با بیلد موفق `./gradlew assembleCafebazaarDebug assembleMyketDebug`.
- [x] 2.3 پیاده‌سازی مدیریت مجوز `RECORD_AUDIO` و `WebChromeClient.onPermissionRequest` (`RESOURCE_AUDIO_CAPTURE`) در `MainActivity.kt` و مدیریت دکمه Back سخت‌افزاری با `@capacitor/app`. تایید با تست ضبط صدا در WebView روی دستگاه/امولاتور اندروید.

## ۳. پلاگین پرداخت درون‌برنامه‌ای (`MarketBillingPlugin.kt`) برای کافه‌بازار و مایکت

- [x] 3.1 افزودن وابستگی Poolakey (در Flavor کافه‌بازار) و فایل‌های `IInAppBillingService.aidl/.kt` (در Flavor مایکت) و انتقال منطق `BazaarBillingDriver.kt` و `MyketBillingDriver.kt` به پلاگین کاستوم `MarketBillingPlugin.kt` با متدهای `purchase(sku, payload, dynamicPriceToken)` و `checkAvailability()`. تایید با کامپایل موفق هر دو Flavor.
- [x] 3.2 اتصال پلاگین `MarketBilling` در React (`CapacitorMarketBillingGateway`) به `POST /api/v2/subscriptions/verify-market-purchase` و هدایت نتیجه تاییدشده به `/payment-result`. تایید با تست واحد جریان خرید و خطای لغو/عدم نصب مارکت.

## ۴. پوش نوتیفیکیشن (FCM) و یادآور محلی لایتنر

- [x] 4.1 اتصال `@capacitor/push-notifications` در `client-app` برای دریافت توکن FCM نیتیو در اندروید و ثبت در `POST /api/v1/notifications/register-token` با `platform = "ANDROID"`. تایید با دریافت لاگ توکن و تست پوش روی دستگاه اندروید.
- [x] 4.2 اتصال `@capacitor/local-notifications` به جریان ذخیره/تغییر یادآور در `ReminderSheet` و `useLeitnerController` برای زمان‌بندی روزانه تکرارشونده و ناوبری به `/leitner` هنگام کلیک روی اعلان. تایید با تست زمان‌بندی و لغو اعلان محلی.

## ۵. تنظیمات سرور (CORS) و اسکریپت‌های بیلد انتشار

- [x] 5.1 افزودن `https://localhost` به تنظیمات CORS در سرور Ktor (`server/`) و نوشتن تست روتینگ برای تایید هدر CORS روی این Origin.
- [x] 5.2 افزودن اسکریپت‌های آماده در `web/apps/client-app/package.json` (`build:cafebazaar` و `build:myket`) و راهنمای بیلد APK/AAB امضاشده برای انتشار. تایید با تولید موفق `app-cafebazaar-release.apk` و `app-myket-release.apk`.

## ۶. تست جامع روی دستگاه واقعی و پاک‌سازی `androidApp/`

- [ ] 6.1 اجرای `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` و تایید صفر خطا؛ تست عملی APKهای کافه‌بازار و مایکت روی گوشی واقعی اندروید (اسپلش، چت با میکروفون و Whistle STT، لایتنر، پوش نوتیفیکیشن و خرید تست کافه‌بازار/مایکت).
- [ ] 6.2 پس از تایید کامل نسخه‌های جدید، حذف پوشه قدیمی `androidApp/` و حذف `include(":androidApp")` از `settings.gradle.kts`. تایید با `git status` و بیلد مجدد پروژه.

## Workflow follow-up

- پس از اتمام و تایید تمام تسک‌ها، تغییر با `openspec-archive-change` آرشیو و به اسناد مرجع اضافه می‌شود.
