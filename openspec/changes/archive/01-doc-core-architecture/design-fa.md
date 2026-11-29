# طراحی فنی: معماری و قراردادهای مشترک (Core Architecture)

## زمینه (Context)
کدهای پایه پروژه در ماژول‌های مشترک کلاینت (`domain`, `data`, `network`, `sharedUI`, `navigation`) و هسته سرور (`server/src/main/kotlin/ir/speaking/core/`) پیاده‌سازی شده‌اند.

## تصمیمات معماری (Decisions)

### ۱. معماری کلاینت (KMP / CMP)
- **ساختار ماژول‌ها**:
  - `domain`: مدل‌های خالص کاتلین، رابط‌های Repository، اینتراکتورها/UseCaseها و `DataResult` برای مدل‌سازی موفقیت/خطا.
  - `data` و `network`: پیاده‌سازی Repositoryها، کلاینت Ktor و نگاشت DTO به مدل‌های دامنه.
  - `sharedUI`: کامپوننت‌های مشترک Compose (`GameModal`، `AppBackButton`، `ThemeController`، دیالوگ‌های عمومی مثل `AnnouncementDialog`).
  - `navigation`: تعریف `AppRoute` (ساختار `@Serializable sealed interface AppRoute : NavKey`) در `Routes.kt`، گراف ناوبری در `AppNavigation.kt` و هماهنگ‌کننده `AppDeepLinkManager.kt`.
- **الگوی MVI**: ViewModelها با `@Factory` در Koin ثبت می‌شوند، وضعیت را با `StateFlow<UiState>` منتشر می‌کنند، رویدادهای یک‌باره را با `Channel` / `SharedFlow` ارسال می‌کنند و از `BackNavigationManager` برای مدیریت دکمه بازگشت سیستمی بهره می‌برند.

### ۲. معماری سرور (Ktor)
- **چرخه راه‌اندازی در `Application.module()`**:
  1. `configureDatabases()` (PostgreSQL + Exposed)
  2. `configureDI()` (Koin)
  3. `configureSecurity()` (JWT برای کاربر و ادمین + بررسی انقضا و لیست سیاه `jti`)
  4. `configureSerialization()` (`kotlinx.serialization`)
  5. `configureCORS()`
  6. `configureWebSockets()`
  7. `configureRoutingException()` (`StatusPages`)
  8. `configureRouting()` (ثبت روت‌های فیچرها + `/health`, `/openapi`, `/openapi.json`, `/openapi/docs`, `/swagger`, `/privacy`)

### ۳. Deep Link و ناوبری چندسکویی
- `AppDeepLinkManager` پیلودهای FCM (`stage_id`, `screen`, `url`, `link`, `click_action`) و آدرس‌های `aispeaking://...` یا `https://aispeaking.ir/#...` را به کلاس‌های `AppRoute` (`SplashRoute`, `IntroVideoRoute`, `LoginRoute`, `MainRoute`, `StageChatRoute`, `ProfileRoute`, `SubscriptionRoute`, `StagesListRoute`, `LeaderboardRoute`, `PlacementTestRoute`, `LeitnerRoute`, `PaymentResultRoute`) نگاشت می‌کند.
