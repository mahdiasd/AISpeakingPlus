# Tasks: Core Architecture & Shared Contracts

## 1. Client Contracts Verification
- [x] Inspect `domain`, `data`, `network`, `sharedUI`, `navigation` module boundaries and MVI pattern
- [x] Document `AppRoute`, `AppNavigation`, and `AppDeepLinkManager` in `navigation/`
- [x] Document RTL `AppBackButton` and center-aligned header standards

## 2. Server Contracts Verification
- [x] Inspect Ktor startup pipeline in `Application.kt` and `ir.speaking.core.*`
- [x] Document dual JWT authentication (`USER_JWT_NAME`, `ADMIN_JWT_NAME`) and `jti` blacklisting
- [x] Document `StatusPages` in `RoutingException.kt` and OpenAPI 3.0.3 endpoints in `Routing.kt`
