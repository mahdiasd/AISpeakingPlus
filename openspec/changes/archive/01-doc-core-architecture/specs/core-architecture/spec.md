# Spec Delta: معماری و قراردادهای مشترک (Core Architecture)

## Purpose

تعریف قراردادهای بنیادی معماری کلاینت (KMP/CMP، Clean Architecture، MVI و RTL)، استانداردهای سرور (Ktor، JWT، هندلینگ خطا و OpenAPI 3.0.3) و ناوبری چندسکویی به همراه Deep Link در پروژه AISpeakingPlus.

## ADDED Requirements

### Requirement: Clean Architecture and MVI Layer Separation
The system SHALL enforce Clean Architecture boundaries across client and server modules, keeping the `domain` layer pure Kotlin and structuring client features with MVI (`StateFlow` for `UiState`, `Channel`/`SharedFlow` for `Effect`, and `Intent`/`Event` handlers).

#### Scenario: جداسازی لایه‌های کلاینت و تزریق وابستگی با Koin
- **WHEN** یک فیچر جدید در کلاینت (`feature/*`) اجرا می‌شود
- **THEN** ViewModel آن از طریق Koin (`@Factory`) ساخته شده و فقط به UseCaseها و Repositoryهای لایه `domain` وابسته است، بدون دسترسی مستقیم به دیتابیس یا جزئیات شبکه

### Requirement: RTL Navigation and Symmetrical Header Standards
The system SHALL position `AppBackButton` at the top-right (`Start` anchor in RTL) with a right-pointing chevron (`ic_back`) and center-aligned screen titles (`TextAlign.Center`) across all Persian RTL screens.

#### Scenario: نمایش دکمه بازگشت و عنوان در صفحات فارسی
- **WHEN** کاربر وارد هر صفحه‌ای با نوار بالایی (TopAppBar) می‌شود
- **THEN** دکمه بازگشت در گوشه بالا-راست قرار دارد، آیکون آن به سمت راست اشاره می‌کند و عنوان صفحه در مرکز تراز شده است

### Requirement: Ktor Non-Blocking Pipeline and Unified Error Handling
The server SHALL run on Ktor Netty with non-blocking coroutine dispatchers (`Dispatchers.IO` for database/I/O) and convert `AppException`, `IllegalArgumentException`, `BadRequestException`, `NotFoundException`, `SerializationException`, and unhandled `Throwable` into unified `FailureResponse` payloads via `StatusPages`.

#### Scenario: خطای اعتبارسنجی یا استثنای دامنه در سرور
- **WHEN** در حین پردازش یک درخواست HTTP استثنای `AppException` یا `IllegalArgumentException` رخ می‌دهد
- **THEN** پلاگین `StatusPages` در `configureRoutingException` پاسخ استاندارد `FailureResponse` را با کد وضعیت HTTP متناظر برمی‌گرداند

### Requirement: Dual JWT Authentication and Token Blacklisting
The server SHALL authenticate user endpoints with `USER_JWT_NAME` and admin endpoints with `ADMIN_JWT_NAME` (reading `Authorization: Bearer` header or `token` query parameter), rejecting expired tokens and tokens whose `jti` is blacklisted in Redis.

#### Scenario: رد کردن توکن منقضی‌شده یا لیست سیاه
- **WHEN** کلاینت با یک توکن منقضی‌شده یا توکنی که پس از خروج در لیست سیاه ثبت شده درخواست ارسال کند
- **THEN** سرور درخواست را با کد `401 Unauthorized` رد می‌کند

### Requirement: Living OpenAPI 3.0.3 Specification
The server SHALL expose `/openapi` and `/openapi.json` endpoints sanitized for OpenAPI 3.0.3 (Apidog Live Sync compatibility) alongside `/openapi/docs` and `/swagger`, derived from Ktor `.describe { ... }` metadata.

#### Scenario: دریافت مستندات زنده OpenAPI
- **WHEN** ابزار Apidog یا توسعه‌دهنده آدرس `/openapi` یا `/openapi.json` را درخواست کند
- **THEN** سرور مشخصات JSON سازگار با OpenAPI 3.0.3 را برمی‌گرداند

### Requirement: Multiplatform Navigation and Deep Link Routing
The client SHALL manage screen transitions via Navigation 3 (`AppNavigation` and `AppRoute`) and route incoming `aispeaking://` URLs, web `#` fragments, and FCM data payloads through `AppDeepLinkManager`, ensuring `MainRoute` is in the back stack for nested destinations.

#### Scenario: باز کردن مقصد عمیق از طریق Deep Link یا پوش نوتیفیکیشن
- **WHEN** رویداد `AppDeepLinkManager.handleUrl` یا `handleDeepLink` برای مسیری مانند `StageChatRoute` یا `LeitnerRoute` دریافت شود
- **THEN** سیستم در صورت نبودن `MainRoute` در استک ابتدا آن را اضافه کرده و سپس کاربر را به مقصد نهایی هدایت می‌کند
