# Design: Splash, Config & Announcements

## Splash & Intro Video Flow
- `SplashViewModel` dispatches `SplashIntent.CheckAuth` in `init`, waits 1200ms, evaluates `hasSeenIntroVideoUseCase()` and `checkAuthStatusUseCase()`, and emits `NavigateToIntroVideo` or `NavigateToMain`.
- `AppNavigation` invokes `SetHasSeenIntroVideoUseCase(true)` when `IntroVideoScreen` finishes or is skipped.

## Config & Health Endpoints
- `GET /health` returns `{"status": "UP"}` unauthenticated.
- `ConfigRouting` handles `GET`/`POST` on `/api/v1/config` and `/api/v2/config`, parses optional `ConfigRequestDto`, registers `firebaseToken` to topic `AISpeakingPublic` if provided, and returns `UpdateResponseDto` (`forceVersion = 10`, `lastVersion = 10`, `suggestVersion = 10`).

## Announcements
- `AnnouncementService.getActiveAnnouncement()` queries the most recently updated `isActive = true` row in `AnnouncementTable`.
- `AppNavigation` fetches `GetActiveAnnouncementUseCase()` on startup and renders `AnnouncementDialog` with `suppressFor24h` toggle when `!isBlocking`.
