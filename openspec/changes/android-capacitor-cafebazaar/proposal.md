# پروپوزال: انتشار نسخه اندروید (کافه‌بازار و مایکت) بر پایه React و Capacitor

## ۱. چرا این تغییر لازم است؟

اپلیکیشن جدید کاربر با **React 19 + TypeScript + Vite** پیاده‌سازی شده است و تیم دیگر قصد ادامه توسعه روی **Compose / KMP** را ندارد. از طرفی برای انتشار نسخه اندروید در **کافه‌بازار** و **مایکت**، استفاده از وب‌اپ صرف (مثل PWA یا TWA) کافی نیست؛ زیرا:
- هر دو مارکت استفاده از **پرداخت درون‌برنامه‌ای بومی خودشان** (Poolakey برای کافه‌بازار و سرویس AIDL برای مایکت) را الزامی می‌دانند و اجازه نمایش درگاه پرداخت مستقیم وب (زرین‌پال) را در نسخه مارکت نمی‌دهند.
- در محیط WebView اندروید، قابلیت‌هایی مثل مجوز میکروفون برای ضبط صدا، پوش نوتیفیکیشن (FCM) و یادآورهای محلی لایتنر باید به‌صورت پایدار و نیتیو متصل شوند.

بنابراین به‌جای نگه‌داشتن Compose WebView و سربار ماژول‌های KMP، از **Capacitor** به‌عنوان یک پوسته سبک نیتیو با دو Product Flavor (`cafebazaar` و `myket`) روی کد React فعلی استفاده می‌کنیم.

---

## ۲. تصمیم‌های کلیدی گرفته‌شده

بر اساس بررسی کدهای فعلی و تصمیم‌گیری محصول، چارچوب اصلی این نسخه به شکل زیر است:

1. **بسته‌بندی آفلاین داخل APK:** خروجی `vite build` در داخل پروژه Capacitor اندروید (`assets/public`) باندل و روی Origin امن `https://localhost` اجرا می‌شود تا لود اولیه آنی باشد و اپ مطابق استاندارد مارکت‌ها عمل کند (نه یک Wrapper صرف به آدرس سایت).
2. **پرداخت انحصاری مارکت‌ها (`cafebazaar` و `myket`):** در بیلدهای اندروید (`VITE_DISTRIBUTION_CHANNEL=cafebazaar|myket`)، درگاه زرین‌پال کاملاً مخفی و غیرفعال می‌شود و خریدها از طریق پلاگین نیتیو واحد (`MarketBillingPlugin`) — با Poolakey برای کافه‌بازار و AIDL (`IInAppBillingService`) برای مایکت — انجام و در سرور (`POST /api/v2/subscriptions/verify-market-purchase`) تایید می‌شوند.
3. **مسیر پروژه و انتقال از `androidApp/`:** پروژه Capacitor در مسیر `web/apps/client-app/android` ایجاد می‌شود. فایل‌ها و منطق مورد نیاز از `androidApp/` (شامل `google-services.json`، آیکون‌های لانچر، `BazaarBillingDriver.kt` و `MyketBillingDriver.kt` + `IInAppBillingService.kt`) به پروژه جدید منتقل می‌شوند. برای اینکه نسخه جدید روی اپ فعلی کاربران به‌عنوان **آپدیت** نصب شود، از همان `applicationId = "ir.aispeaking"`، کلید امضای `keystore.jks` و `keystore.properties` (در ریشه مخزن) و `versionCode >= 11` استفاده می‌شود. پس از تایید بیلد و تست موفق نسخه Capacitor، پوشه قدیمی `androidApp/` حذف می‌شود.
4. **اعلان‌ها و یادآور لایتنر:** پوش نوتیفیکیشن سرور با **FCM نیتیو** (`@capacitor/push-notifications` و `google-services.json` موجود) و یادآور روزانه لایتنر با **اعلان محلی نیتیو** (`@capacitor/local-notifications`) پیاده‌سازی می‌شوند.
5. **تشخیص گفتار (Whistle STT) و مجوز میکروفون:** مدل ۱۸٫۴ مگابایتی Whistle مثل نسخه وب، اولین بار از سرور دانلود و در `Cache API` ذخیره می‌شود تا حجم APK سبک بماند. در بخش نیتیو اندروید، هم مجوز زمان اجرای `RECORD_AUDIO` و هم `WebChromeClient.onPermissionRequest` هندل می‌شوند.

---

## ۳. محدوده تغییرات (Scope)

- **اپلیکیشن React (`web/apps/client-app` و پکیج‌های مرتبط):**
  - پشتیبانی از بیلد سه‌کاناله (`web`، `cafebazaar`، `myket`) برای مسیر پایه (`/` در برابر `/app/`)، آدرس کامل سرور (`VITE_API_BASE_URL`) و انتخاب درگاه پرداخت (`BillingGateway`).
  - نمایش صحیح هر دو مدل تخفیف مارکتی در UI اشتراک (`dynamicDiscountToken` برای کافه‌بازار و `bonusDays` + `userMessage` برای مایکت).
  - اتصال پل نیتیو پرداخت مارکت، FCM نیتیو، یادآور محلی لایتنر و کنترل نسخه آپدیت (`force_version` / `suggest_version`).
- **پوسته اندروید Capacitor (`web/apps/client-app/android`):**
  - تعریف دو Product Flavor در Gradle (`cafebazaar` و `myket`) با امضای `keystore.jks`.
  - پلاگین کاستوم `MarketBillingPlugin.kt` (شامل منطق Poolakey کافه‌بازار و AIDL مایکت از `androidApp/`).
  - مدیریت مجوز میکروفون WebView و دکمه Back اندروید.
- **انتقال از `androidApp/` و پاک‌سازی:**
  - انتقال دارایی‌ها و کدهای لازم و حذف `androidApp/` (و ارجاع آن در `settings.gradle.kts`) پس از تایید کامل بیلد و تست نسخه جدید.
- **بک‌اند Ktor (`server/`):**
  - افزودن Origin داخلی Capacitor (`https://localhost`) به تنظیمات CORS سرور.

---

## ۴. خارج از محدوده (Out of Scope)

- حذف سایر ماژول‌های بلااستفاده KMP (مثل `sharedUI`، `feature/*`، `iosApp`، `desktopApp`، `webApp`) که در یک تسک پاک‌سازی جداگانه انجام می‌شود تا دیف این تغییر متمرکز بماند.
- انتشار نسخه iOS یا مارکت‌های غیر از کافه‌بازار و مایکت.
- باندل کردن مدل ۱۸٫۴ مگابایتی Whistle داخل فایل APK.
