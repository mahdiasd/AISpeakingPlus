# Design: Web Phase 2 — Intro Video & Briefing (`03-intro`)

## Architecture & Module Boundaries
- **Package**: `web/packages/features/intro` (`@aispeaking/feature-intro`), depending only on `@aispeaking/domain` and `@aispeaking/ui` (no cross-feature imports).
- **Entry Source Contract**:
  - `IntroEntrySource = 'splash' | 'profile'`
  - Default when `/intro` is opened directly or from `SplashRoute`: `'splash'`.
  - When opened from Profile (`StoryVideoCard`), navigated with `state: { source: 'profile' }` (or `?source=profile` fallback).
- **MVI Contract (`IntroContract.ts`)**:
  - `IntroUiState`: `{ source: IntroEntrySource; isPlayingVideo: boolean; isMuted: boolean; showUnmuteHint: boolean; videoUrl: string }`
  - `IntroIntent`: `'START_PLAYBACK' | 'VIDEO_ENDED' | 'SKIP' | 'BACK' | 'TOGGLE_MUTE' | 'UNMUTE_HINT_CLICKED' | 'AUTOPLAY_BLOCKED_MUTED' | 'VIDEO_ERROR'`
  - `IntroEffect`: `'NAVIGATE_TO_MAIN' | 'NAVIGATE_BACK'`

## Immediate Persistence & Navigation
- On `START_PLAYBACK` (user taps glowing play badge or `"تماشای داستان بازی"`):
  1. Immediately invoke `setHasSeenIntroVideoUseCase.execute(true)` so `has_seen_intro_video = "true"` is persisted before/as playback begins.
  2. Set `isPlayingVideo = true`.
- On `SKIP` (only reachable when `source === 'splash'`):
  1. Invoke `setHasSeenIntroVideoUseCase.execute(true)`.
  2. Emit `NAVIGATE_TO_MAIN` (`/main`, `replace: true`).
- On `BACK` (only reachable when `source === 'profile'`):
  1. Emit `NAVIGATE_BACK` (`navigate(-1)` or fallback `/profile`).
- On `VIDEO_ENDED` or `VIDEO_ERROR`:
  1. Set `isPlayingVideo = false`.
  2. Emit `NAVIGATE_BACK` if `source === 'profile'`, else `NAVIGATE_TO_MAIN`.

## UI & Video Player Details
- **Briefing View (`isPlayingVideo === false`)**:
  - `minHeight: 100dvh`, `dir="rtl"`, theme-aware vertical gradient (`#090A10 -> #141726 -> #090A10` in dark mode, `#F4F6FB -> #EAF0FC -> #F4F6FB` in light mode).
  - Top bar:
    - Start anchor (top-right): `AppBackButton` rendered **only** when `source === 'profile'`.
    - Center: `"داستان بازی"` (`17px`, bold, `text-align: center`).
    - End anchor (top-left): Glass button `"رد کردن"` (`36px` height, `12px`) rendered **only** when `source === 'splash'`.
  - Center content (`max-width: 380px`):
    - `108px` glowing radial blue badge (`#0A84FF`) with `56px` `#007AFF` inner circle + `PlayIcon`.
    - Heading `"داستان بازی چطور شروع می‌شود؟"` (`20px`, bold).
    - Story description (Tehran-to-London mission copy, `14px`, `line-height: 23px`, `var(--game-text-secondary)`, `text-align: justify`).
    - Primary button `"تماشای داستان بازی"` (`50px` height, `PlayIcon`).
    - Secondary glass button `"ورود مستقیم به مراحل"` (`46px` height) rendered **only** when `source === 'splash'`.
- **HTML5 Video Player Overlay (`isPlayingVideo === true`)**:
  - Fullscreen dark backdrop (`rgba(0,0,0,0.92)`), centered `max-width: 430px`, `max-height: 900px`, `<video playsInline preload="auto" src={videoUrl}>` (`object-fit: cover`).
  - Top bar inside player: mute/unmute button (`🔊` / `🔇`) and (only when `source === 'splash'`) `"رد کردن ›"` skip button; when `source === 'profile'`, show `AppBackButton` or close button to return to profile.
  - Autoplay fallback: try `video.play()` unmuted; if rejected, set `video.muted = true`, call `video.play()`, and show `"🔊 برای شنیدن صدا لمس کنید"` pill at bottom.
