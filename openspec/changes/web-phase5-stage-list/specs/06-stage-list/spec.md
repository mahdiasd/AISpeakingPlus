# Delta Spec: 06-stage-list (Web Phase 5 Implementation)

## ADDED Requirements

### Requirement: Backend Paginated Stage Catalog (`GET /api/v2/stages`)
The Ktor server SHALL support `page` (default `1`, min `1`) and `pageSize` (default `40`, clamped `1..100`) query parameters on `GET /api/v2/stages`, returning `StageCatalogResponse` with aggregate curriculum counters (`totalStages`, `completedStagesCount`, `totalStarsEarned`, `activeStageOrderIndex`) and `PagingMeta` (`page`, `totalPages`, `totalItems`) with OpenAPI 3.0.3 `.describe` metadata.

#### Scenario: Fetching paginated stage catalog page 1 and page 2
- **WHEN** a client requests `GET /api/v2/stages?page=1&pageSize=40`
- **THEN** the server returns up to 40 stages ordered by `orderIndex`, accurate curriculum-wide `totalStages` / `completedStagesCount` / `totalStarsEarned`, and `pagingMeta = { page: 1, totalPages, totalItems }`

#### Scenario: Clamping out-of-range page or pageSize parameters
- **WHEN** a client requests `GET /api/v2/stages?page=0&pageSize=500`
- **THEN** the server normalizes `page = 1` and clamps `pageSize = 100` without returning a 500 error

### Requirement: React StageList Feature (`@aispeaking/feature-stage-list`) with Automatic Load More
The React web client SHALL implement `@aispeaking/feature-stage-list` at `/stages` matching `06-stage-list` (`StagesListScreen.kt`), fetching 40 stages per page, automatically triggering `LOAD_MORE` via scroll/IntersectionObserver when `hasMore && !isLoadingMore`, deduplicating stages by `id`, preserving accurate header stats across pages, and rendering a responsive mobile/desktop RTL layout.

#### Scenario: Automatic infinite scroll appends next page without duplicates
- **WHEN** the user scrolls to the bottom sentinel while `page < totalPages` and no load-more request is active
- **THEN** `useStageListController` displays a bottom loading indicator, fetches `page + 1` with `pageSize = 40`, deduplicates by `stage.id`, and appends new stages grouped cleanly by `phaseNumber`

#### Scenario: Responsive mobile and desktop frosted layout
- **WHEN** `/stages` is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** the frosted ambient backdrop from `currentStage.backgroundUrl` fills the viewport cleanly, the timeline column centers within a balanced `max-width` on desktop, and zero horizontal overflow occurs
