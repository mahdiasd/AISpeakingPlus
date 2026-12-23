# Design: Web Phase 1 — React Monorepo & Splash

## Context
Phase 1 establishes the React web foundation under `web/` without modifying Android, Ktor backend, or legacy `webApp/`.

## Architecture & Decisions
1. **Monorepo (`web/pnpm-workspace.yaml`)**:
   - `packages/domain` (`@aispeaking/domain`): `lib: ["ES2022"]` (no `DOM`) enforces Clean Architecture purity at compile time.
   - `packages/api-client` (`@aispeaking/api`): wraps `fetch` with `AbortController` timeout, `NetworkResponseDto<T>` envelope unwrapping, `Authorization: Bearer` injection only when token is non-blank (omitted in Guest mode), and `BrowserStorageAdapter` backed by `localStorage` with in-memory fallback.
   - `packages/design-system` (`@aispeaking/ui`): CSS custom properties under `:root` (`light`) and `[data-theme="dark"]` (`dark`) ported 1:1 from `GameTokens.kt`; compositor-only animations (`transform`, `opacity`) with `prefers-reduced-motion` and `prefers-reduced-transparency` fallbacks; bundled `Vazirmatn` + `Poppins` TTF fonts.
   - `packages/features/splash` (`@aispeaking/feature-splash`): MVI (`splashContract.ts`, `useSplashController.ts`, `SplashScreen.tsx`) depending only on `@aispeaking/domain` and `@aispeaking/ui`.
   - `apps/client-app` (`@aispeaking/client-app`): Vite SPA with `base: '/app/'`, `BrowserRouter` (`basename="/app"`), `React.lazy` code-splitting, PWA `manifest.json` + icons, and dev proxy to `https://staging.aispeaking.ir`.

## Risks / Trade-offs
- **TypeScript vs Kotlin/JS**: Pure TS keeps initial gzipped JS bundle under ~100 KB and avoids Kotlin/JS interop friction; API parity is maintained against Ktor DTOs and OpenAPI 3.0.3.
