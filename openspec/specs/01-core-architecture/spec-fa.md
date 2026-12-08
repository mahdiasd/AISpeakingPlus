# مشخصات رفتاری: معماری و قراردادهای مشترک (Core Architecture)

## هدف (Purpose)

تعریف قراردادهای بنیادی معماری کلاینت (KMP/CMP، Clean Architecture، MVI و RTL)، استانداردهای سرور (Ktor، JWT، هندلینگ خطا و OpenAPI 3.0.3) و ناوبری چندسکویی به همراه Deep Link در پروژه AISpeakingPlus.

## نیازمندی‌ها (Requirements)

### نیازمندی ۱: جداسازی لایه‌های Clean Architecture و الگوی MVI
سیستم **باید** مرزهای Clean Architecture را در ماژول‌های کلاینت و سرور رعایت کند؛ لایه `domain` کاملاً کاتلین خالص باشد و فیچرهای کلاینت با الگوی MVI (`StateFlow` برای `UiState`، `Channel`/`SharedFlow` برای `Effect` و هندلرهای `Intent`/`Event`) پیاده‌سازی شوند.

#### سناریو: جداسازی لایه‌های کلاینت و تزریق وابستگی با Koin
- **هنگامی که** یک فیچر جدید در کلاینت (`feature/*`) اجرا می‌شود
- **آن‌گاه** ViewModel آن از طریق Koin (`@Factory`) ساخته شده و فقط به UseCaseها و Repositoryهای لایه `domain` وابسته است، بدون دسترسی مستقیم به دیتابیس یا جزئیات شبکه

### نیازمندی ۲: استانداردهای ناوبری راست‌به‌چپ (RTL) و تراز متقارن عنوان
سیستم **باید** دکمه بازگشت (`AppBackButton`) را در گوشه بالا-راست (`Start` در RTL) با آیکون رو به راست (`ic_back`) قرار دهد و عنوان صفحات را در نوار بالایی وسط‌چین (`TextAlign.Center`) کند.

#### سناریو: نمایش دکمه بازگشت و عنوان در صفحات فارسی
- **هنگامی که** کاربر وارد هر صفحه‌ای با نوار بالایی (TopAppBar) می‌شود
- **آن‌گاه** دکمه بازگشت در گوشه بالا-راست قرار دارد، آیکون آن به سمت راست اشاره می‌کند و عنوان صفحه در مرکز تراز شده است

### نیازمندی ۳: پایپ‌لاین غیرمسدودکننده Ktor و مدیریت یکپارچه خطا
سرور **باید** روی موتور Netty با دیسپچرهای غیرمسدودکننده (`Dispatchers.IO` برای دیتابیس و I/O) اجرا شود و خطاهای `AppException`، `IllegalArgumentException`، `BadRequestException`، `NotFoundException`، `SerializationException` و `Throwable` را از طریق `StatusPages` به ساختار یکپارچه `FailureResponse` تبدیل کند.

#### سناریو: خطای اعتبارسنجی یا استثنای دامنه در سرور
- **هنگامی که** در حین پردازش یک درخواست HTTP استثنای `AppException` یا `IllegalArgumentException` رخ دهد
- **آن‌گاه** پلاگین `StatusPages` در `configureRoutingException` پاسخ استاندارد `FailureResponse` را با کد وضعیت HTTP متناظر برمی‌گرداند

### نیازمندی ۴: احراز هویت دوگانه JWT و لیست سیاه توکن
سرور **باید** اندپوینت‌های کاربر را با `USER_JWT_NAME` و اندپوینت‌های ادمین را با `ADMIN_JWT_NAME` (از هدر `Authorization: Bearer` یا پارامتر کوئری `token`) احراز هویت کند و توکن‌های منقضی‌شده یا ثبت‌شده در لیست سیاه Redis (`jti`) را رد نماید.

#### سناریو: رد کردن توکن منقضی‌شده یا لیست سیاه
- **هنگامی که** کلاینت با یک توکن منقضی‌شده یا توکنی که پس از خروج در لیست سیاه ثبت شده درخواست ارسال کند
- **آن‌گاه** سرور درخواست را با کد `401 Unauthorized` رد می‌کند

### نیازمندی ۵: مستندات زنده OpenAPI 3.0.3
سرور **باید** اندپوینت‌های `/openapi` و `/openapi.json` را با خروجی سازگار با OpenAPI 3.0.3 (برای همگام‌سازی زنده Apidog) در کنار `/openapi/docs` و `/swagger` از متادیتای `.describe { ... }` تولید و ارائه دهد.

#### سناریو: دریافت مستندات زنده OpenAPI
- **هنگامی که** ابزار Apidog یا توسعه‌دهنده آدرس `/openapi` یا `/openapi.json` را درخواست کند
- **آن‌گاه** سرور مشخصات JSON سازگار با OpenAPI 3.0.3 را برمی‌گرداند

### نیازمندی ۶: ناوبری چندسکویی و مسیریابی Deep Link
کلاینت **باید** جابه‌جایی بین صفحات را با Navigation 3 (`AppNavigation` و `AppRoute`) مدیریت کند و لینک‌های `aispeaking://`، فرگمنت‌های `#` در وب و پیلودهای FCM را از طریق `AppDeepLinkManager` مسیریابی نماید و پیش از مقصدهای تو در تو، حضور `MainRoute` در استک را تضمین کند.

#### سناریو: باز کردن مقصد عمیق از طریق Deep Link یا پوش نوتیفیکیشن
- **هنگامی که** رویداد `AppDeepLinkManager.handleUrl` یا `handleDeepLink` برای مسیری مانند `StageChatRoute` یا `LeitnerRoute` دریافت شود
- **آن‌گاه** سیستم در صورت نبودن `MainRoute` در استک ابتدا آن را اضافه کرده و سپس کاربر را به مقصد نهایی هدایت می‌کند

### نیازمندی ۷: کش فایل‌های استاتیک و نسخه‌گذاری آدرس تصاویر (Cache-Busting)
سرور Ktor (`Routing.kt`) فایل‌های استاتیک `/resources/stages` (`static/stages`) را با هدر `Cache-Control: public, max-age=86400, must-revalidate` (۱ روز) و مسیر `/resources` (`static`) را به‌صورت استاتیک سرو می‌کند؛ اما در لایه Nginx (`location /resources/`، `/uploads/` و `/audio_cache/`) مقدار `expires 30d` و `Cache-Control: public, no-transform` (۳۰ روز / `max-age=2592000`) اعمال می‌شود که توسط CDN آروان‌کلود نیز در لبه کش (`x-cache: HIT`) می‌گردد. به همین دلیل، هنگام جایگزینی تصاویر مراحل (`bg_*.webp`) یا آواتارهای کاراکتر (`stage_*_avatar.webp`) در `server/src/main/resources/static/`، مقدار `STAGE_ASSET_VERSION` (`?v=<version>`) در `StageSeedData.kt` **باید** افزایش یابد تا `seedOrSyncStages()` در `Databases.kt` هنگام راه‌اندازی سرور آدرس‌های جدید را در دیتابیس ثبت کند (یا کش CDN پاک شود).

#### سناریو: بروزرسانی تصاویر مراحل بدون کاهش زمان کش ۳۰ روزه
- **هنگامی که** فایل‌های `.webp` پس‌زمینه یا آواتار مراحل در `server/src/main/resources/static/` تغییر می‌کنند
- **آن‌گاه** `STAGE_ASSET_VERSION` در `StageSeedData.kt` افزایش یافته (`/resources/.../*.webp?v=<version>`) و هنگام اجرای سرور در جدول `stages` همگام‌سازی می‌شود تا کلاینت‌ها و مرورگرها بدون معطلی ۳۰ روزه کش Nginx/ArvanCloud، تصویر جدید را دریافت کنند
