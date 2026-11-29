# پروپوزال: مستندسازی معماری و قراردادهای مشترک (Core Architecture)

## چرا (Why)

پروژه AISpeakingPlus از ابتدا بر پایه معماری تمیز (Clean Architecture)، چندسکویی کاتلین (KMP / Compose Multiplatform) و سرور ناهمگام Ktor پیاده‌سازی شده است، اما مستندات رسمی OpenSpec برای قراردادهای پایه آن ثبت نشده بود. این سند قراردادهای معماری کلاینت، سرور، ناوبری و Deep Link را به عنوان مبنای رسمی سیستم مستند می‌کند.

## چه چیزهایی مستند می‌شود (What Changes)

- **معماری کلاینت (KMP / CMP)**: جداسازی ماژول‌های `domain`، `data`، `network`، `sharedUI`، `navigation` و `feature/*`، الگوی MVI (`UiState`، `Intent/Event`، `Effect`)، مدیریت خطا با `DataResult` و استانداردهای راست‌به‌چپ (RTL) و `AppBackButton`.
- **معماری سرور (Ktor)**: پایپ‌لاین غیرمسدودکننده Netty، پلاگین‌های `configureDatabases`، `configureDI`، `configureSecurity` (JWT با `USER_JWT_NAME` و `ADMIN_JWT_NAME`)، `configureSerialization`، `configureCORS`، `configureWebSockets`، `configureRoutingException` (`StatusPages`) و تولید خودکار OpenAPI 3.0.3 سازگار با Apidog در `/openapi` و `/openapi.json`.
- **ناوبری و Deep Link**: ناوبری Navigation 3 در `AppNavigation`، مسیرهای تایپ‌شده `AppRoute` در `Routes.kt` و هماهنگ‌کننده `AppDeepLinkManager` برای لینک‌های `aispeaking://`، فرگمنت‌های وب و پوش نوتیفیکیشن FCM.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `core-architecture`: قراردادهای پایه معماری کلاینت (Clean Architecture، MVI، RTL)، سرور (Ktor، JWT، StatusPages، OpenAPI 3.0.3) و سامانه ناوبری و Deep Link چندسکویی.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `domain/`، `data/`، `network/`، `sharedUI/`، `navigation/`، `feature/*`
- **سرور**: `server/src/main/kotlin/ir/speaking/Application.kt` و پکیج `ir.speaking.core.*`
- **پلتفرم‌ها**: Android، iOS، Web (Wasm/JS)، Desktop
