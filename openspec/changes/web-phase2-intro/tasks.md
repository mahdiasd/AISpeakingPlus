# Tasks: Web Phase 2 — Intro Video & Briefing (`03-intro`)

## 1. Design System (`@aispeaking/ui`)
- [x] Check `web/packages/design-system/src/` and add `AppBackButton` (RTL top-right `>` chevron button matching `AppBackButton.kt`) and `PlayIcon` if not already present, with unit test.

## 2. Feature Package (`@aispeaking/feature-intro`)
- [x] Scaffold `web/packages/features/intro` (`package.json`, `tsconfig.json`, `vitest.config.ts`) depending on `@aispeaking/domain` and `@aispeaking/ui`.
- [x] Implement `IntroContract.ts` (`IntroEntrySource`, `IntroUiState`, `IntroIntent`, `IntroEffect`) and `useIntroController.ts` (including immediate `setHasSeenIntroVideoUseCase.execute(true)` on `START_PLAYBACK`).
- [x] Implement `IntroScreen.tsx` and `IntroVideoPlayer.tsx` matching `IntroVideoScreen.kt` (theme-aware gradient, conditional `AppBackButton` for `source === 'profile'`, conditional skip buttons for `source === 'splash'`, glowing `108px` play badge, HTML5 `<video>` with autoplay-muted fallback).
- [x] Add unit tests in `web/packages/features/intro/src/__tests__/IntroScreen.test.tsx` covering: `source='splash'` vs `source='profile'` button visibility, immediate `setHasSeenIntroVideoUseCase(true)` on play start, skip navigation, and autoplay-blocked muted fallback.

## 3. Client App Wiring (`@aispeaking/client-app`)
- [x] Add `@aispeaking/feature-intro` dependency to `web/apps/client-app/package.json`.
- [x] Create `web/apps/client-app/src/routes/IntroRoute.tsx`, replace `IntroPlaceholderPage` in `App.tsx` and `PlaceholderScreens.tsx`, and update `SplashRoute.tsx` to pass `state: { source: 'splash' }`.

## 4. Verification
- [x] Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors.
- [x] Verify `/intro` in Playwright (`1280x900` desktop & `390x844` mobile, light & dark themes, both `splash` and `profile` entry sources) with zero `console.error` / `pageerror`.
