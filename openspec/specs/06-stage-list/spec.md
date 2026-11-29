# 06-stage-list Specification

## Purpose

Defines the categorized StageList screen (`StagesListScreen` / `/stages`), backed by paginated stage retrieval (`pageSize=40`) with automatic infinite-scroll load-more, responsive mobile and desktop web layout using existing portrait artwork without extra image generation, season progress summary header, phase group headers, per-stage timeline cards with lock/star states, and lock-status-aware navigation.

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

### Requirement: Responsive Web & Mobile Layout, Frosted Backdrop, and Symmetrical RTL Top Bar
StageList SHALL render an RTL (`dir="rtl"`) responsive layout across mobile (`< 768px`) and desktop/tablet (`>= 768px`) viewports using the existing `currentStage.backgroundUrl` as an ambient frosted-glass backdrop without requiring separate desktop images, paired with a centered max-width column on wide screens and a symmetrical top bar (`AppBackButton` top-right with `>`, centered `"همه مراحل"`, gold `GameStatPill` top-left).

#### Scenario: Responsive rendering on mobile and desktop viewports
- **WHEN** StageList is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** the ambient frosted backdrop fills the viewport cleanly without stretched artifacts, the timeline and cards remain centered within a comfortable readable max-width on desktop (full-width padded on mobile), and zero horizontal overflow occurs

#### Scenario: Navigating back from StageList to Home
- **WHEN** the user taps the top-right `AppBackButton` on `/stages`
- **THEN** the client navigates back to Home (`/home`)

### Requirement: Season Stats Header, Phase Group Headers, and Stage Timeline Cards
StageList SHALL display a `StagesHeaderStatsCard` (using server aggregate totals `totalStarsEarned`, `completedStagesCount`, `totalStages` so stats remain accurate across pages), a `PhaseHeaderCard` for each `phaseNumber`, and a `StageListItemCard` timeline entry per stage with node state, LTR-isolated `characterName`, `62px` artwork thumbnail (`object-cover` centered on subject), earned stars or lock badge, best-score/lock hint, and status CTA chip.

#### Scenario: Rendering season stats and phase progress headers
- **WHEN** stages are loaded and grouped by `phaseNumber`
- **THEN** `StagesHeaderStatsCard` renders `seasonTitleFa`, `"totalStars / maxStars"`, `"completedStages از totalStages مرحله تکمیل شده"`, percentage pill, and progress bar, while each `PhaseHeaderCard` renders the phase orb (`phaseNumber` or checkmark when complete), `"فاز X"`, `phaseTitleFa`, and `"تکمیل شد ✨"` or `"X از Y"`

#### Scenario: Rendering active, completed, and locked stage timeline cards
- **WHEN** a phase contains completed, active, and locked stages
- **THEN** completed stages show gold star nodes, `GameStars`, and `"بهترین امتیاز: X"`; the active stage (`currentActiveStageIndex`) shows a pulsing blue play node, `"مرحله فعلی تو"`, and `"ادامه مکالمه"`; subscription-locked stages show a crown overlay and `"ویژه اشتراک"`; and prerequisite-locked stages show a lock icon and `"اول مرحله قبل رو تموم کن"`

### Requirement: Stage Selection Routing and Lock Feedback
Tapping a `StageListItemCard` SHALL log stage analytics (`stage_opened` or `stage_locked_click`) and route according to `stage.lockStatus` (aligned with `GET /api/v2/stages/{stageId}` `enforceStageAccess` returning `401` or `402`), navigating unlocked stages to chat, gated stages to subscription or login, and showing a toast for prerequisite locks.

#### Scenario: Tapping a prerequisite-locked stage on StageList
- **WHEN** the user taps a stage with `lockStatus == LOCKED_PREVIOUS_STAGE`
- **THEN** StageList logs `stage_locked_click` and displays the bottom floating toast `"برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی."` for 3.5 seconds without navigating

#### Scenario: Tapping unlocked, subscription-locked, or registration-locked stages
- **WHEN** the user taps a stage on `/stages`
- **THEN** `UNLOCKED` navigates to `/chat/{stageId}`, `LOCKED_SUBSCRIPTION` navigates to `/subscription`, and `LOCKED_REGISTRATION` navigates to `/login`
