# 01-core-architecture Specification

## Purpose

Defines the foundational client architecture (KMP/CMP, Clean Architecture, MVI, RTL), server standards (Ktor, JWT, error handling, OpenAPI 3.0.3), and multiplatform navigation/deep-linking across AISpeakingPlus.

## Requirements

### Requirement: Clean Architecture and MVI Layer Separation
The system SHALL enforce Clean Architecture boundaries across client and server modules, keeping the `domain` layer pure Kotlin and structuring client features with MVI (`StateFlow` for `UiState`, `Channel`/`SharedFlow` for `Effect`, and `Intent`/`Event` handlers).

#### Scenario: Client layer isolation and Koin injection
- **WHEN** a client feature (`feature/*`) is instantiated
- **THEN** its ViewModel is provided via Koin (`@Factory`) and depends only on `domain` use cases and repository interfaces without direct database or network library access

### Requirement: RTL Navigation and Symmetrical Header Standards
The system SHALL position `AppBackButton` at the top-right (`Start` anchor in RTL) with a right-pointing chevron (`ic_back`) and center-aligned screen titles (`TextAlign.Center`) across all Persian RTL screens.

#### Scenario: Back button and title alignment in Persian screens
- **WHEN** a user opens any screen containing a TopAppBar
- **THEN** the back button sits at the top-right corner with a right-pointing chevron and the title is centered symmetrically

### Requirement: Ktor Non-Blocking Pipeline and Unified Error Handling
The server SHALL run on Ktor Netty with non-blocking coroutine dispatchers (`Dispatchers.IO` for database/I/O) and convert `AppException`, `IllegalArgumentException`, `BadRequestException`, `NotFoundException`, `SerializationException`, and unhandled `Throwable` into unified `FailureResponse` payloads via `StatusPages`.

#### Scenario: Domain or validation exception handling
- **WHEN** an `AppException` or `IllegalArgumentException` is thrown during an HTTP request
- **THEN** `StatusPages` in `configureRoutingException` responds with a standardized `FailureResponse` and the corresponding HTTP status code

### Requirement: Dual JWT Authentication and Token Blacklisting
The server SHALL authenticate user endpoints with `USER_JWT_NAME` and admin endpoints with `ADMIN_JWT_NAME` (reading `Authorization: Bearer` header or `token` query parameter), rejecting expired tokens and tokens whose `jti` is blacklisted in Redis.

#### Scenario: Expired or blacklisted token rejection
- **WHEN** a client sends a request with an expired JWT or a token whose `jti` was blacklisted upon logout
- **THEN** the server rejects the request with `401 Unauthorized`

### Requirement: Living OpenAPI 3.0.3 Specification
The server SHALL expose `/openapi` and `/openapi.json` endpoints sanitized for OpenAPI 3.0.3 (Apidog Live Sync compatibility) alongside `/openapi/docs` and `/swagger`, derived from Ktor `.describe { ... }` metadata.

#### Scenario: Fetching live OpenAPI specification
- **WHEN** Apidog or a developer requests `/openapi` or `/openapi.json`
- **THEN** the server returns a valid OpenAPI 3.0.3 JSON specification

### Requirement: Multiplatform Navigation and Deep Link Routing
The client SHALL manage screen transitions via Navigation 3 (`AppNavigation` and `AppRoute`) and route incoming `aispeaking://` URLs, web `#` fragments, and FCM data payloads through `AppDeepLinkManager`, ensuring `MainRoute` is in the back stack for nested destinations.

#### Scenario: Opening a nested destination via deep link or push notification
- **WHEN** `AppDeepLinkManager.handleUrl` or `handleDeepLink` receives a route such as `StageChatRoute` or `LeitnerRoute`
- **THEN** the navigation coordinator ensures `MainRoute` is present in the back stack and pushes the target route

### Requirement: Remote Staging Backend Proxy for Web Development
The React web client (`web/apps/client-app`) SHALL proxy `/api` and `/uploads` requests during local Vite development to the remote staging server (`https://staging.aispeaking.ir` by default, overridable via `VITE_API_PROXY_TARGET`) so frontend development does not depend on running a local Ktor server.

#### Scenario: Local Vite dev server proxies API traffic to staging
- **WHEN** a developer runs the React web client locally and the app requests `/api/v2/config` or `/api/announcements/active`
- **THEN** Vite proxies the request to `https://staging.aispeaking.ir` with `changeOrigin: true` without requiring a local backend on port `8080`

### Requirement: Static Resource Caching and Versioned Asset Cache-Busting
The system SHALL serve bundled static assets from Ktor (`Routing.kt`) with `Cache-Control: public, max-age=86400, must-revalidate` (1 day) on `/resources/stages` (`static/stages`) and default static handling on `/resources` (`static`), while Nginx (`location /resources/`, `/uploads/`, and `/audio_cache/`) SHALL apply `expires 30d` and `Cache-Control: public, no-transform` (30 days / `max-age=2592000`), which ArvanCloud CDN caches at the edge (`x-cache: HIT`). Because `/resources/*` assets are cached for 30 days at the proxy/CDN layer, any update to bundled stage backgrounds (`bg_*.webp`) or character avatars (`stage_*_avatar.webp`) SHALL increment `STAGE_ASSET_VERSION` (`?v=<version>`) in `StageSeedData.kt` (synced to PostgreSQL on startup by `seedOrSyncStages()` in `Databases.kt`) or purge the CDN cache.

#### Scenario: Updating bundled stage artwork without reducing 30-day cache TTL
- **WHEN** bundled stage background or avatar `.webp` files in `server/src/main/resources/static/` are replaced
- **THEN** `STAGE_ASSET_VERSION` in `StageSeedData.kt` is incremented (producing `/resources/.../*.webp?v=<version>`), `seedOrSyncStages()` updates `stages.background_url` and `stages.character_avatar_url` on server startup, and clients fetch the new asset immediately without waiting 30 days for Nginx/ArvanCloud cache expiry
