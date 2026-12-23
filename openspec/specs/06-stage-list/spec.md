# 06-stage-list Specification

## Purpose

Defines the categorized StageList screen (`StagesListScreen` / `/stages`), backed by paginated stage retrieval (`pageSize=40`) with automatic infinite-scroll load-more, responsive mobile (indented single-column with curved dashed phase connectors) and desktop/tablet (2–3 column glassmorphic grid) web layout over a calm grain backdrop (`NoiseBg`), neutral frosted-glass season progress summary header, typographic phase group headers, `GlassCard` stage cards with lock/star states and translucent `GlassCardCta` buttons, and lock-status-aware navigation.

## Requirements

### Requirement: Paginated Stage Retrieval (40 Items Per Page) and Automatic Infinite Scroll
StageList SHALL fetch stages in pages of 40 items via `GET /api/v2/stages?page={page}&pageSize=40` (returning `stages`, `currentTier`, aggregate summary totals `totalStages` / `completedStagesCount` / `totalStarsEarned`, and `pagingMeta` `{ page, totalPages, totalItems }`), merging local guest progress when unauthenticated, sorting by ascending `orderIndex`, and automatically loading the next page when the user scrolls near the end of the list (`page < totalPages`).

#### Scenario: Initial load of page 1 (40 stages) on StageList
- **WHEN** the user opens `/stages`
- **THEN** the client requests `GET /api/v2/stages?page=1&pageSize=40`, renders the aggregate header totals from the response, displays the first 40 stages grouped by `phaseNumber`, and records `hasMore = pagingMeta.page < pagingMeta.totalPages`

#### Scenario: Automatic load-more when scrolling near bottom
- **WHEN** the user scrolls near the bottom of the StageList while `hasMore` is true and `isLoadingMore` is false
- **THEN** the client sets `isLoadingMore = true`, shows a bottom inline loading indicator, requests `GET /api/v2/stages?page={nextPage}&pageSize=40`, deduplicates by `stage.id`, appends the new stages in `orderIndex` order, and updates `pagingMeta`

#### Scenario: Preventing duplicate load-more calls at end of catalog
- **WHEN** `pagingMeta.page >= pagingMeta.totalPages` (`hasMore == false`) or a page fetch is already in flight
- **THEN** scrolling to the bottom does not issue additional `GET /api/v2/stages` requests

#### Scenario: Loading and retry error states on StageList
- **WHEN** initial load is in progress with an empty list, or fails with an empty list
- **THEN** StageList shows `"در حال بارگذاری مرحله‌های ماجراجویی…"` during loading, or the error message with a `"تلاش دوباره"` button on failure (and a non-blocking retry/toast if a subsequent `loadMore` page fails)

### Requirement: Responsive Web & Mobile Layout, Grain Backdrop, and Floating Symmetrical RTL Top HUD
StageList SHALL render an RTL (`dir="rtl"`) responsive layout across mobile (`< 768px`, single-column indented with continuous curved dashed phase connectors) and tablet/desktop (`>= 768px` 2-column, `>= 1024px` 3-column grid within `max-width: 1080px`) viewports over a calm theme-aware grain backdrop (`NoiseBg`) and a floating symmetrical glass top HUD (`AppBackButton` top-right with `>`, centered `"همه مراحل"` glass pill, and reusable `StarsBadgeButton` top-left).

#### Scenario: Responsive rendering on mobile and desktop viewports
- **WHEN** StageList is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** the grain backdrop fills the viewport cleanly in both light and dark themes, mobile cards indent from the right with continuous curved dashed connectors to each stage's vertical center, desktop displays a 3-column glass card grid without hover clipping, and zero horizontal overflow occurs

#### Scenario: Navigating back from StageList to Home
- **WHEN** the user taps the top-right `AppBackButton` on `/stages`
- **THEN** the client navigates back to Home (`/home`)

### Requirement: Season Stats Header, Phase Group Headers, and Glass Stage Cards
StageList SHALL display a neutral frosted-glass `StagesHeaderStatsCard` (no colored glow, using server aggregate totals `totalStarsEarned`, `completedStagesCount`, `totalStages` so stats remain accurate across pages), a minimal typographic `PhaseHeaderCard` for each `phaseNumber`, and a `GlassCard`-based `StageListItemCard` per stage with `48px` thumbnail/avatar (`object-cover` centered on subject), LTR-isolated `characterName`, `titleFa`, `briefingFa`, earned `GameStars` + `"بهترین امتیاز"` or active badge, and a full-width translucent `GlassCardCta`.

#### Scenario: Rendering season stats and phase progress headers
- **WHEN** stages are loaded and grouped by `phaseNumber`
- **THEN** `StagesHeaderStatsCard` renders `seasonTitleFa`, `"totalStars / maxStars"`, `"completedStages از totalStages مرحله تکمیل شده"`, percentage pill, and progress bar on a neutral frosted-glass surface, while each `PhaseHeaderCard` renders the `"فاز X"` pill (with checkmark when complete), `phaseTitleFa`, and `"تکمیل شد ✨"` or `"X از Y"`

#### Scenario: Rendering active, completed, and locked stage cards
- **WHEN** a phase contains completed, active, and locked stages
- **THEN** completed stages show gold-toned `GlassCard`, `GameStars`, `"بهترین امتیاز: X"`, and `"تکرار مرحله"`; the active stage (`currentActiveStageIndex`) shows a blue-toned `GlassCard` with 3D desktop tilt, `"مرحله فعلی تو"`, and `"ادامه مکالمه"`; subscription-locked stages show a ruby-toned `GlassCard` with crown overlay and `"ویژه اشتراک"`; registration-locked stages show a violet-toned `GlassCard` with `"ورود به حساب"`; and prerequisite-locked stages show a slate-toned `GlassCard` with lock icon and `"قفل"`

### Requirement: Stage Selection Routing and Lock Feedback
Tapping a `StageListItemCard` SHALL log stage analytics (`stage_opened` or `stage_locked_click`) and route according to `stage.lockStatus` (aligned with `GET /api/v2/stages/{stageId}` `enforceStageAccess` returning `401` or `402`), navigating unlocked stages to chat, gated stages to subscription or login, and showing a toast for prerequisite locks.

#### Scenario: Tapping a prerequisite-locked stage on StageList
- **WHEN** the user taps a stage with `lockStatus == LOCKED_PREVIOUS_STAGE`
- **THEN** StageList logs `stage_locked_click` and displays the bottom floating toast `"برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی."` for 3.5 seconds without navigating

#### Scenario: Tapping unlocked, subscription-locked, or registration-locked stages
- **WHEN** the user taps a stage on `/stages`
- **THEN** `UNLOCKED` navigates to `/chat/{stageId}`, `LOCKED_SUBSCRIPTION` navigates to `/subscription`, and `LOCKED_REGISTRATION` navigates to `/login`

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
- **THEN** `useStageListController` displays a bottom loading indicator, fetches `page + 1` with `pageSize = 40`, deduplicates by `stage.id`, appends new stages grouped cleanly by `phaseNumber`

#### Scenario: Responsive mobile and desktop frosted layout
- **WHEN** `/stages` is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** the frosted ambient backdrop from `currentStage.backgroundUrl` fills the viewport cleanly, the timeline column centers within a balanced `max-width` on desktop, and zero horizontal overflow occurs
