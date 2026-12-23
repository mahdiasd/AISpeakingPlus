# Proposal: Web Phase 2 — Intro Video & Briefing (`03-intro`)

## Why
Phase 1 (`web-phase1-splash`) replaced `/intro` with a temporary `IntroPlaceholderPage`. To complete the onboarding flow in the React web client (`web/`), `/intro` must match the Compose `IntroVideoScreen.kt` visual design and `03-intro` specification, including source-aware controls (back button only from Profile, skip buttons only from Splash), immediate persistence of `SetHasSeenIntroVideoUseCase(true)` when playback begins, and a mobile-native HTML5 `<video>` player with browser autoplay-with-sound fallback.

## What Changes
- Create `@aispeaking/feature-intro` (`web/packages/features/intro`) with clean MVI state/controller (`IntroUiState`, `IntroIntent`, `IntroEffect`, `useIntroController`) and `IntroScreen` matching `IntroVideoScreen.kt`.
- Add `AppBackButton` and play icon (`PlayIcon`) to `@aispeaking/ui` (`web/packages/design-system`) if not already exported, following `GameTokens.kt` / `GameKit.kt` and RTL standards (top-right start anchor with right-pointing `>` chevron).
- Implement the React HTML5 `<video>` overlay player (`IntroVideoPlayer`) with mute/unmute toggle, tap-to-pause/resume, autoplay-with-sound fallback (`"🔊 برای شنیدن صدا لمس کنید"`), and error recovery.
- Replace `IntroPlaceholderPage` in `@aispeaking/client-app` (`web/apps/client-app`) with lazy-loaded `IntroRoute`, passing entry source (`splash` vs `profile`) and wiring `SetHasSeenIntroVideoUseCase(true)` immediately upon playback start or skip.
- Update `SplashRoute` to navigate to `/intro` with `state: { source: 'splash' }` (or query/location state) so skip controls appear for first-time onboarding.

## Impact
- **New package**: `web/packages/features/intro` (`@aispeaking/feature-intro`).
- **Updated packages**: `web/packages/design-system` (if `AppBackButton` / `PlayIcon` added), `web/apps/client-app` (`App.tsx`, `IntroRoute.tsx`, `SplashRoute.tsx`, `PlaceholderScreens.tsx`).
- **Spec**: Implements `openspec/specs/03-intro/spec.md`.
- **No changes** to Android, Ktor backend, or legacy `webApp/`.
