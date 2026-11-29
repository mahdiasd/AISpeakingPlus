# Design: Core Architecture & Shared Contracts

## Client Architecture (KMP / CMP)
- **Modules**: `domain` (pure Kotlin entities, repository interfaces, use cases, `DataResult`), `data` & `network` (repository implementations, Ktor client, DTO mappers), `sharedUI` (reusable Compose components, `AppBackButton`, `ThemeController`, `AnnouncementDialog`), `navigation` (`Routes.kt`, `AppNavigation.kt`, `AppDeepLinkManager.kt`).
- **MVI**: ViewModels registered as `@Factory` in Koin expose `StateFlow<UiState>`, emit one-off effects via `Channel`/`SharedFlow`, and integrate with `BackNavigationManager`.

## Server Architecture (Ktor)
- `Application.module()` initializes `configureDatabases()`, `configureDI()`, `configureSecurity()`, `configureSerialization()`, `configureCORS()`, `configureWebSockets()`, `configureRoutingException()`, and `configureRouting()`.
- `Security.kt` configures `USER_JWT_NAME` and `ADMIN_JWT_NAME` (reading `Authorization: Bearer` or `?token=`), checks token expiration, and rejects blacklisted `jti` tokens.
- `RoutingException.kt` maps `AppException`, `IllegalArgumentException`, `BadRequestException`, `NotFoundException`, `SerializationException`, and `Throwable` to `FailureResponse`.
- `Routing.kt` serves `/health`, `/openapi`, `/openapi.json` (sanitized for OpenAPI 3.0.3), `/openapi/docs`, `/swagger`, and `/privacy`.
