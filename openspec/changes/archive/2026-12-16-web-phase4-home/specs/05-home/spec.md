# Delta Spec: 05-home (Web Phase 4 Implementation)

## ADDED Requirements

### Requirement: Backend Home Lookahead Endpoint (`GET /api/v2/stages/home`)
The Ktor server SHALL expose `GET /api/v2/stages/home` with optional JWT authentication, `enforceNotSuspended`, and `lookahead` query parameter (default `2`, clamped to `0..10`), returning `HomeStagesResponse` (`currentTier`, `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, and `stages` containing only the active stage plus up to `lookahead` subsequent stages) with OpenAPI 3.0.3 `.describe` metadata.

#### Scenario: Fetching Home lookahead window on backend
- **WHEN** a client requests `GET /api/v2/stages/home?lookahead=2`
- **THEN** the server returns `200 OK` with `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, and `stages` slice starting at the first stage with `stars == 0` (or the final stage when all are completed) with length `<= 3`

#### Scenario: End-of-curriculum flag when no upcoming stages remain
- **WHEN** the active or final stage is within the final `lookahead` window of published stages
- **THEN** the server sets `hasMoreUpcoming = false` so clients do not issue repeated refetch requests

### Requirement: React Home Package (`@aispeaking/feature-home`) and `/home` Route Standardization
The React web client SHALL implement `@aispeaking/feature-home` at `/home` matching `05-home` (`JourneyMapScreen.kt`), updating `SplashRoute`, `IntroRoute`, and `LoginRoute` to navigate to `/home` (with `/main` redirecting to `/home`), promoting stages locally from the 3-stage buffer, halting refetches when `hasMoreUpcoming == false` and all stages are complete, and rendering a responsive mobile/desktop single-image layout.

#### Scenario: Responsive mobile and desktop rendering from single portrait artwork
- **WHEN** `/home` is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** mobile displays full-bleed `100dvh` portrait artwork while desktop displays a two-layer ambient blurred backdrop plus framed portrait character composition from the same `backgroundUrl` without cropping faces or causing horizontal overflow

#### Scenario: Preventing infinite loop when all stages are completed
- **WHEN** `hasMoreUpcoming == false` and `completedStagesCount >= totalStages`
- **THEN** `useHomeController` emits no further `/api/v2/stages/home` requests and `HomeScreen` displays a clear curriculum-completion banner allowing replay or navigation to `/stages`
