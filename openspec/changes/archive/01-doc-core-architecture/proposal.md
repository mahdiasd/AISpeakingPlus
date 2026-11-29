# Proposal: Core Architecture & Shared Contracts

## Why

AISpeakingPlus is built on Clean Architecture, Kotlin Multiplatform (KMP) / Compose Multiplatform (CMP), and an asynchronous Ktor backend, but its foundational contracts were not formally captured in OpenSpec. This baseline specification documents the client, server, navigation, and deep-link contracts.

## What Changes

- **Client Architecture (KMP / CMP)**: Module boundaries (`domain`, `data`, `network`, `sharedUI`, `navigation`, `feature/*`), MVI pattern (`UiState`, `Intent/Event`, `Effect`), `DataResult` error handling, and Persian RTL `AppBackButton` / header symmetry rules.
- **Server Architecture (Ktor)**: Non-blocking Netty coroutine pipeline (`configureDatabases`, `configureDI`, `configureSecurity`, `configureSerialization`, `configureCORS`, `configureWebSockets`, `configureRoutingException`, `configureRouting`) and OpenAPI 3.0.3 generation at `/openapi` and `/openapi.json`.
- **Navigation & Deep Links**: Navigation 3 graph in `AppNavigation`, typed `AppRoute` destinations in `Routes.kt`, and `AppDeepLinkManager` for `aispeaking://` URIs, web `#` fragments, and FCM data payloads.

## Capabilities

### New Capabilities
- `01-core-architecture`: Core client Clean Architecture/MVI/RTL contracts, Ktor server pipeline/JWT/StatusPages/OpenAPI 3.0.3, and multiplatform navigation/deep-linking.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `domain/`, `data/`, `network/`, `sharedUI/`, `navigation/`, `feature/*`
- **Server**: `server/src/main/kotlin/ir/speaking/Application.kt`, `ir.speaking.core.*`
- **Targets**: Android, iOS, Web (Wasm/JS), Desktop
