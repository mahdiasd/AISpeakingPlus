# Proposal: Web Phase 4 — Home Journey Screen & `/home` Route (`05-home`)

## Why
Following `04-auth-guest-session` (`web-phase3-auth`), unauthenticated and authenticated users are redirected to a temporary placeholder page instead of the main Home journey screen (`JourneyMapScreen`), and the current backend stage endpoint (`GET /api/v2/stages`) returns the entire stage catalog at once even though Home only needs the active stage and aggregate progress counters. Additionally, the web client route `/main` should be standardized to `/home` for consistent terminology across specs and UI, and desktop/tablet viewports need a responsive presentation built from the single existing portrait stage artwork without generating separate desktop images.

## What Changes
- **Route Standardization (`/home`)**:
  - Standardize the Home route path from `/main` to `/home` in `@aispeaking/client-app` (`App.tsx`, `SplashRoute.tsx`, `IntroRoute.tsx`, `LoginRoute.tsx`) with a `/main` -> `/home` redirect for legacy bookmarks.
- **Backend Ktor (`server/`)**:
  - Add `HomeStagesResponse` DTO (`currentTier`, `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, `stages`) and `StageRepository.getHomeStages(userId, lookahead)` returning only the active current stage (`stars == 0`, or last stage if all completed) plus up to `lookahead` (default `2`) upcoming stages.
  - Expose `GET /api/v2/stages/home` in `stageRouting.kt` with OpenAPI 3.0.3 `.describe { ... }` metadata, optional JWT auth, and `enforceNotSuspended`.
- **Domain (`@aispeaking/domain`) & API Client (`@aispeaking/api`)**:
  - Add `Stage`, `StageProgress`, `LocalGuestProgress`, `AccessTier`, `StageLockStatus`, `HomeStagesWindow`, `SubscriptionStatus`, `JourneyLeaderboard`, and `LeitnerDueSummary` domain models, repositories, and use cases (`GetHomeStagesUseCase`, `GetStageDetailUseCase`, `GetCurrentAccessTierUseCase`, `CheckSubscriptionStatusUseCase`, `GetJourneyLeaderboardUseCase`, `GetDueCardsCountUseCase`).
  - Add `StageApi` (`/api/v2/stages/home`, `/api/v2/stages/{stageId}`, `/api/v2/progress/sync`), `SubscriptionApi`, `LeaderboardApi`, `LeitnerApi`, and full local guest progress persistence/sync (`StageRepositoryImpl`, `StageProgressRepositoryImpl`).
- **Design System (`@aispeaking/ui`)**:
  - Add `GameStatPill`, `RubySubscriptionButton`, `GameAvatar`, `GameStars`, `GameSheet`, and Home icons/assets (`ic_flashcard.png`, `StarIcon`, `GemIcon`, `ProfileIcon`, `HistoryIcon`, `CrownIcon`, `LockIcon`, `DoneIcon`, `ScenarioIcon`, `RoadmapIcon`).
- **Feature Package (`@aispeaking/feature-home`)**:
  - Create `web/packages/features/home` with `HomeContract.ts`, `useHomeController.ts` (3-stage lookahead buffer promotion, end-of-curriculum guard preventing infinite refetches when `hasMoreUpcoming === false`, guest 401 isolation, on-demand past-stage detail lookup), and responsive `HomeScreen.tsx` (mobile full-bleed portrait + desktop/tablet ambient-backdrop two-layer layout using the single `backgroundUrl` image), `StageBriefingDialog`, `RegisterBottomSheet`, `JourneyLeaderboardSheet`, and 2-step `journey_map` guide.

## Capabilities

### New Capabilities
<!-- None — implements existing 05-home specification. -->

### Modified Capabilities
- `05-home`: Implement the lightweight `GET /api/v2/stages/home?lookahead=2` endpoint in Ktor, the `@aispeaking/feature-home` React package at `/home` with responsive desktop/mobile single-image layout and end-of-curriculum completion state, and standardize web navigation from `/main` to `/home`.

## Impact
- **New package**: `web/packages/features/home` (`@aispeaking/feature-home`).
- **Updated backend**: `server/` (`StageResponse.kt`, `StageRepository.kt`, `stageRouting.kt`, `StageRoutingTest.kt`, `OpenApiRoutingTest.kt`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app`.
- **Spec**: Implements `openspec/specs/05-home/spec.md`.
- **No changes** to Android Compose UI (`feature/main/`).
