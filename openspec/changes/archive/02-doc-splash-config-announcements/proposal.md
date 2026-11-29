# Proposal: Splash, Config & Announcements

## Why

The application startup flow—checking auth and intro-video state, fetching force-update/app config, registering push tokens, and displaying broadcast announcements—is implemented across client and server and needs an official OpenSpec baseline.

## What Changes

- **Splash Screen (`feature/splash`)**: Displays branding (1200ms delay), evaluates `HasSeenIntroVideoUseCase` and `CheckAuthStatusUseCase`, routes to `IntroVideoRoute` or `MainRoute`, and supports `SplashIntent.Retry` on error.
- **Health & App Config (`/health`, `/api/v1/config`, `/api/v2/config`)**: Returns `ConfigResponseDto` (`UpdateResponseDto` with `forceVersion`, `lastVersion`, `suggestVersion`, `link`, `message`) and optionally registers `firebaseToken` via `DeviceTokenService`.
- **Broadcast Announcements (`/api/announcements/active`, `AnnouncementDialog`)**: Fetches the latest active announcement, styles by `type` (`INFO`, `WARNING`, `ERROR`, `SUCCESS`), enforces `isBlocking`, supports 24-hour suppression (`SuppressAnnouncementUseCase`), and handles button actions (`OPEN_URL`, `NAVIGATE`, `RELOAD`, `EXIT_APP`, `CLOSE`).

## Capabilities

### New Capabilities
- `02-splash-config-announcements`: Splash routing, server health/config, intro video onboarding, and broadcast announcement dialogs.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/splash/`, `navigation/AppNavigation.kt`, `sharedUI/.../AnnouncementDialog.kt`
- **Server**: `server/.../core/Routing.kt`, `server/.../feature/config/`, `server/.../feature/announcement/`
