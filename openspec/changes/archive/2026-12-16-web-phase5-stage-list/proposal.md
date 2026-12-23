# Proposal: Web Phase 5 — StageList Screen & Paginated Stages API (`06-stage-list`)

## Why
Phase 4 (`web-phase4-home`) wired `/home` and added a temporary `StagesPlaceholderPage` at `/stages`. To complete the stage browsing and progression timeline in the React web client (`web/`) matching `StagesListScreen.kt` and `openspec/specs/06-stage-list/spec.md`, `/stages` must be powered by a paginated backend endpoint (`pageSize=40` with `PagingMeta` and aggregate curriculum totals) and implement automatic infinite-scroll load-more, season/phase progress headers, timeline stage cards, and responsive desktop/mobile layout.

## What Changes
- **Backend Ktor (`server/`)**:
  - Extend `StageCatalogResponse` with aggregate curriculum counters (`totalStages`, `completedStagesCount`, `totalStarsEarned`, `activeStageOrderIndex`) and update `StageRepository.getStageCatalog(userId, page, pageSize)` to slice stages by `page` (default `1`) and `pageSize` (default `40`, clamped `1..100`) while computing `PagingMeta` (`totalPages`, `totalItems`, `page`).
  - Update `GET /api/v2/stages` in `stageRouting.kt` with `page` and `pageSize` query parameters in its OpenAPI 3.0.3 `.describe` metadata and add pagination unit/routing tests in `StageRoutingTest.kt`.
- **Domain (`@aispeaking/domain`) & API Client (`@aispeaking/api`)**:
  - Add `StageCatalogPage` (`stages`, `currentTier`, `totalStages`, `completedStagesCount`, `totalStarsEarned`, `activeStageOrderIndex`, `page`, `totalPages`, `totalItems`, `hasMore`) and `GetStagesPageUseCase` in `@aispeaking/domain`.
  - Add `HttpClient.getPaged<T>()` (returning `pagingMeta` alongside `data`), `StageApi.getStagesPage(page, pageSize)`, and `StageRepositoryImpl.getStagesPage(tier, page, pageSize)` (merging local guest progress into both page items and aggregate totals).
- **Design System (`@aispeaking/ui`)**:
  - Ensure all StageList icons (`RefreshIcon`, `StarIcon`, `CrownIcon`, `LockIcon`, `PlayIcon`, `DoneIcon`, `AppBackButton`, `GameStatPill`, `GameStars`, `GameAvatar`, `GameChip`) are exported and ready without duplication.
- **StageList Feature Package (`@aispeaking/feature-stage-list`)**:
  - Create `web/packages/features/stage-list` with clean MVI contract (`StageListContract.ts`), `useStageListController.ts` (initial page 1 of 40, automatic `LOAD_MORE` triggered via IntersectionObserver / scroll sentinel without duplicate in-flight requests, analytics hooks, lock-status routing & 3.5s prerequisite toast), and responsive `StageListScreen.tsx` (ambient frosted backdrop over `currentStage.backgroundUrl`, symmetrical RTL top bar, `StagesHeaderStatsCard`, `PhaseHeaderCard`, and `StageListItemCard` timeline).
- **Client App (`@aispeaking/client-app`)**:
  - Wire `GetStagesPageUseCase` into `appContainer` (`di/container.ts`) and replace `StagesPlaceholderPage` at `/stages` in `App.tsx` with lazy-loaded `StageListRoute.tsx`.

## Capabilities

### New Capabilities
<!-- None — implements existing 06-stage-list specification. -->

### Modified Capabilities
- `06-stage-list`: Add Ktor server pagination (`page`, `pageSize=40`, `PagingMeta`, aggregate totals) on `GET /api/v2/stages`, `@aispeaking/feature-stage-list` React package at `/stages` with automatic infinite scroll, and responsive desktop/mobile presentation.

## Impact
- **New package**: `web/packages/features/stage-list` (`@aispeaking/feature-stage-list`).
- **Updated backend**: `server/` (`StageResponse.kt`, `StageRepository.kt`, `stageRouting.kt`, `StageRoutingTest.kt`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system` (if any icon/helper additions needed), `web/apps/client-app`.
- **Spec**: Implements `openspec/specs/06-stage-list/spec.md`.
- **No changes** to Android Compose UI (`feature/stages_list/`).
