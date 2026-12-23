# Tasks: Web Phase 1 — React Monorepo & Splash

## 1. Monorepo & Domain / API Foundation
- [x] 1.1 Configure `web/pnpm-workspace.yaml`, `web/package.json`, and `web/tsconfig.base.json` (`strict: true`, `noUncheckedIndexedAccess: true`)
- [x] 1.2 Implement `@aispeaking/domain` models (`User`, `AuthStatus`, `AppConfig`, `Announcement`, `DataResult`, `AppError`), repository interfaces, and use cases (`CheckAuthStatusUseCase`, `HasSeenIntroVideoUseCase`, `SetHasSeenIntroVideoUseCase`, `GetAppConfigUseCase`, `GetActiveAnnouncementUseCase`, `SuppressAnnouncementUseCase`)
- [x] 1.3 Write unit tests for `@aispeaking/domain` use cases (12 tests passing)
- [x] 1.4 Implement `@aispeaking/api` (`HttpClient`, `httpErrorMapper`, `StorageKeys`, `BrowserStorageAdapter`/`MemoryStorageAdapter`, DTOs, mappers, APIs, and `ConfigRepositoryImpl`, `AnnouncementRepositoryImpl`, `AuthRepositoryImpl`)
- [x] 1.5 Write unit tests for `@aispeaking/api` (`HttpClient` and repositories — 10 tests passing)

## 2. Design System & Splash Feature
- [x] 2.1 Copy `ic_logo.png` and `Vazirmatn`/`Poppins` fonts into `web/packages/design-system/src/assets/`
- [x] 2.2 Implement `@aispeaking/ui` Light/Dark CSS tokens (`tokens.css`), `@font-face` (`fonts.css`), SVG icons (`Icons.tsx`), `GameText`, `AppLoadingIndicator`, `GlassPanel`, `GameButton`, `GameModal`, `SupportDialog`, and `AnnouncementDialog`
- [x] 2.3 Write component tests for `SupportDialog` and `AnnouncementDialog` (3 tests passing)
- [x] 2.4 Implement `@aispeaking/feature-splash` MVI contract (`splashContract.ts`), controller (`useSplashController.ts`), and `SplashScreen.tsx` matching `SplashScreen.kt`
- [x] 2.5 Write integration tests for `SplashScreen` + `useSplashController` (4 tests passing)

## 3. Client App, Proxy & Verification Gates
- [x] 3.1 Implement `@aispeaking/client-app` (`vite.config.ts` with `base: '/app/'` and staging proxy, `index.html`, `manifest.json`, PWA icons, `container.ts`, `useThemeMode.ts`, `SplashRoute.tsx`, and `/intro` + `/main` placeholders)
- [x] 3.2 Run `pnpm --dir web typecheck`, `pnpm --dir web test` (29/29 passing), and `pnpm --dir web build`
- [x] 3.3 Verify Splash in Playwright across desktop (`1280x900`) and mobile (`390x844`) in both Dark and Light themes with zero console/page errors
- [x] 3.4 Verify live Splash initialization in browser against `https://staging.aispeaking.ir` proxy (`200 OK` on `/api/v2/config` and `/api/announcements/active`)
