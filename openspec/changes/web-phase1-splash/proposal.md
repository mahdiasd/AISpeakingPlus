# Proposal: Web Phase 1 — React Monorepo & Splash Screen

## Why
The legacy Compose Web (`webApp/`) target carries heavy Wasm/Skiko bundle overhead and slower mobile browser startup. Introducing a dedicated React 19 + TypeScript (`pnpm` workspace) monorepo under `web/` provides fast initial load, native mobile web ergonomics, and vertical feature isolation while preserving the exact Apple Liquid Glass design system (`GameTokens.kt` / `GameKit.kt`) and Clean Architecture + MVI contracts.

## What Changes
- Bootstrap `web/` `pnpm` workspace monorepo (`typescript` strict, `vitest`, Vite 6, React 19).
- Implement `@aispeaking/domain` (`web/packages/domain`) with pure TypeScript models, repository interfaces, and use cases for `AuthStatus`, `AppConfig`, and `Announcement` (zero React/DOM dependencies).
- Implement `@aispeaking/api` (`web/packages/api-client`) aligned with Ktor OpenAPI DTOs (`/api/v2/config`, `/api/announcements/active`, `/api/v2/auth/me`), Bearer JWT handling, 401 session clearing, and 24h announcement suppression storage.
- Implement `@aispeaking/ui` (`web/packages/design-system`) porting `GameTokens.kt`, `GameKit.kt`, `AppLoadingIndicator.kt`, `SupportDialog.kt`, `AnnouncementDialog.kt`, Vazirmatn/Poppins fonts, and vector icons.
- Implement `@aispeaking/feature-splash` (`web/packages/features/splash`) with MVI (`SplashUiState`, `SplashIntent`, `SplashEffect`) and `SplashScreen` matching `SplashScreen.kt`.
- Implement `@aispeaking/client-app` (`web/apps/client-app`) with `base: '/app/'`, React Router (`/`, `/intro`, `/main` placeholders), PWA manifest/icons, mobile-native viewport/CSS, and remote staging proxy (`https://staging.aispeaking.ir`).

## Impact
- **New directory**: `web/` (isolated from Android, Ktor backend, and legacy `webApp/`).
- **Updated spec**: `openspec/specs/01-core-architecture/spec.md` (remote staging dev proxy) and delta spec for `02-splash-config-announcements`.
- **No breaking changes** to existing KMP/Android/Ktor modules.
