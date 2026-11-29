## ADDED Requirements

### Requirement: React Web Splash Initialization and Routing
The React web client (`@aispeaking/feature-splash` and `@aispeaking/client-app` served under `/app/`) SHALL display `SplashScreen` matching `SplashScreen.kt` (floating logo with violet radial glow, `AI Speaking Plus` in Poppins, Persian tagline in Vazirmatn, and `AppLoadingIndicator`), evaluate `GetAppConfigUseCase`, `CheckAuthStatusUseCase`, `HasSeenIntroVideoUseCase`, and `GetActiveAnnouncementUseCase` in parallel after the branding delay, and navigate to `/intro` (first-time users) or `/main` (returning users).

#### Scenario: First-time web user redirects to intro placeholder
- **WHEN** the React web app opens at `/app/` with `has_seen_intro_video` unset/false and `/api/v2/config` succeeds with no active announcement
- **THEN** the app navigates to `/app/intro`

#### Scenario: Server error on web splash with retry and support dialog
- **WHEN** `/api/v2/config` fails or returns an error
- **THEN** `SplashScreen` displays the frosted coral-bordered error card (`اتصال برقرار نشد`), allows retrying via `RETRY` intent (`تلاش دوباره`), and opens `SupportDialog` via `ارتباط با پشتیبانی`

#### Scenario: Non-blocking announcement 24h suppression on web splash
- **WHEN** `/api/announcements/active` returns a non-blocking announcement and the user checks `تا ۲۴ ساعت آینده نشون نده` and dismisses/confirms
- **THEN** `SuppressAnnouncementUseCase` stores a 24-hour expiration timestamp under `announcement_suppress_<id>` in `localStorage` and proceeds with navigation
