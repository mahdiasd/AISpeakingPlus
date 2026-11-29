# Design: Web Phase 5 — StageList Screen & Paginated Stages API (`06-stage-list`)

## Context
See `proposal.md` for motivation and scope. Currently:
- `GET /api/v2/stages` in `StageRepository.kt` returns every published stage in one unpaginated list (`StageCatalogResponse(currentTier, stages)`).
- `@aispeaking/domain` and `@aispeaking/api` already define `Stage`, `StageProgress`, `StageLockStatus`, `AccessTier`, `StageApi`, `StageRepositoryImpl`, and `HttpClient`, while `HttpClient.get()` currently omits `parsed.pagingMeta` from `DataResult`.
- `@aispeaking/ui` already exports `AppBackButton`, `GameStatPill`, `GameAvatar`, `GameStars`, `GameChip`, `GameButton`, `GameText`, `GlassPanel`, `AppLoadingIndicator`, `StarIcon`, `CrownIcon`, `LockIcon`, `PlayIcon`, `DoneIcon`, `RefreshIcon`, and `toFaDigits`.
- `@aispeaking/client-app` currently renders `StagesPlaceholderPage` at `/stages`.

## Goals / Non-Goals

**Goals:**
- Add backward-compatible pagination (`page=1`, `pageSize=40`, `PagingMeta`) and curriculum-wide summary totals to `GET /api/v2/stages` in Ktor.
- Add `HttpClient.getPaged<T>()` and `GetStagesPageUseCase` (`StageCatalogPage`) cleanly in `@aispeaking/api` and `@aispeaking/domain`.
- Implement `@aispeaking/feature-stage-list` with Clean Architecture + MVI parity to `StagesListScreen.kt`, `StagesHeaderStatsCard.kt`, `PhaseHeaderCard.kt`, and `StageListItemCard.kt`.
- Support automatic infinite-scroll `loadMore` (`IntersectionObserver` sentinel + scroll fallback) with deduplication, in-flight locking, and non-blocking `loadMoreError` retry.
- Support responsive desktop (`>= 768px`) and mobile (`< 768px`) RTL layouts using the existing `currentStage.backgroundUrl` frosted backdrop without separate desktop image generation.

**Non-Goals:**
- Modifying `/home` (`05-home` is already implemented).
- Implementing `/chat/:stageId`, `/subscription`, or `/login` redirect target features (StageList routes to existing `/login` for `LOCKED_REGISTRATION`, `/subscription` for `LOCKED_SUBSCRIPTION`, and `/chat/:stageId` for `UNLOCKED`).

## Decisions

### 1. Backward-Compatible Paginated `GET /api/v2/stages` (`server/`)
- **DTO (`StageCatalogResponse`)**:
  ```kotlin
  @Serializable
  data class StageCatalogResponse(
      val currentTier: String,
      val stages: List<StageSummaryResponse>,
      val totalStages: Int = stages.size,
      val completedStagesCount: Int = 0,
      val totalStarsEarned: Int = 0,
      val activeStageOrderIndex: Int? = null
  )
  ```
  Default values preserve compatibility with Android/KMP `StageCatalogDto` deserialization.
- **Pagination in `StageRepository.getStageCatalog(userId, page, pageSize)`**:
  - Normalize `safePage = maxOf(1, page)` and `safePageSize = pageSize.coerceIn(1, 100)` (default `40` in `stageRouting.kt`).
  - Compute full-catalog lock statuses (`resolveLockStatus` needs predecessor progress across the ordered catalog) and aggregate totals (`totalStages`, `completedStagesCount`, `totalStarsEarned`, `activeStageOrderIndex`) before slicing `fromIndex = ((safePage - 1) * safePageSize).coerceAtMost(stageSummaries.size)` to `toIndex = (fromIndex + safePageSize).coerceAtMost(stageSummaries.size)`.
  - Compute `totalItems = stageSummaries.size.toLong()` and `totalPages = if (totalItems == 0L) 1 else ((totalItems + safePageSize - 1) / safePageSize).toInt()`.
  - Return `call.successRespond(catalog, message = "Stages retrieved successfully", pagingMeta = PagingMeta(totalPages = totalPages, totalItems = totalItems, page = safePage))`.

### 2. Paged HTTP Support & Guest Progress Merge (`@aispeaking/domain` & `@aispeaking/api`)
- **`HttpClient.getPaged<T>`**: Returns `DataResult<{ data: T; pagingMeta: PagingMetaDto | null }>` without breaking existing `get<T>()` callers.
- **`StageCatalogPage` (Domain model)**:
  ```ts
  export interface StageCatalogPage {
    readonly currentTier: AccessTier;
    readonly stages: readonly Stage[];
    readonly totalStages: number;
    readonly completedStagesCount: number;
    readonly totalStarsEarned: number;
    readonly activeStageOrderIndex: number | null;
    readonly page: number;
    readonly totalPages: number;
    readonly totalItems: number;
    readonly hasMore: boolean;
  }
  ```
- **Guest local progress merge**: When `tier === 'GUEST'` (or token empty), merge `localGuestProgress` into each stage in the returned page AND adjust `completedStagesCount` / `totalStarsEarned` on page 1 if any locally completed guest stage has `stars > 0` not yet reflected by the server. On `401 Unauthorized`, clear stale token and retry as guest (matching `getHomeStages` behavior).

### 3. MVI Controller & Infinite Scroll (`@aispeaking/feature-stage-list`)
- **`StageListContract.ts`**:
  - `StageListUiState`: `{ isLoading, isLoadingMore, stages, currentTier, totalStages, completedStagesCount, totalStarsEarned, activeStageOrderIndex, page, totalPages, hasMore, errorMessage, loadMoreError, toastMessage }`
  - `StageListIntent`: `'LOAD_INITIAL' | 'LOAD_MORE' | 'REFRESH' | 'STAGE_CLICKED' | 'BACK_CLICKED' | 'DISMISS_TOAST' | 'RETRY_LOAD_MORE'`
  - `StageListEffect`: `'NAVIGATE_BACK' | 'NAVIGATE_TO_CHAT' | 'NAVIGATE_TO_SUBSCRIPTION' | 'NAVIGATE_TO_LOGIN'`
- **`useStageListController.ts`**:
  - Guard `isFetchingRef` to prevent duplicate concurrent requests for initial load or `LOAD_MORE`.
  - Deduplicate appended pages by `stage.id` and sort ascending by `orderIndex`.
  - On `STAGE_CLICKED`:
    - `UNLOCKED` -> emit `NAVIGATE_TO_CHAT` (`/chat/${stage.id}`)
    - `LOCKED_SUBSCRIPTION` -> emit `NAVIGATE_TO_SUBSCRIPTION` (`/subscription`)
    - `LOCKED_REGISTRATION` -> emit `NAVIGATE_TO_LOGIN` (`/login`)
    - `LOCKED_PREVIOUS_STAGE` -> set `toastMessage = 'برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی.'` with a 3.5s auto-dismiss timer.

### 4. Visual & Responsive Design (`StageListScreen.tsx`)
- **Frosted Backdrop**: Blurred/dimmed `currentStage?.backgroundUrl` (or theme fallback gradient when empty) + subtle radial blue bloom (`rgba(10,132,255,0.15)` in dark, `0.08` in light).
- **Symmetrical Top Bar**: Sticky/translucent RTL header (`max-width: 760px` centered inner container) with `AppBackButton` at top-right (`>`), `"همه مراحل"` centered, and `GameStatPill` (`totalStarsEarned`) at top-left.
- **Scroll Content (`max-width: 720px` centered on desktop, full width with `14px` horizontal padding on mobile)**:
  - `StagesHeaderStatsCard`: Season pill (`seasonTitleFa`), stars capsule (`"totalStars / maxStars"`), `"completedStages از totalStages مرحله تکمیل شده"`, `"٪X"` badge, animated gradient progress bar.
  - `PhaseHeaderCard`: 3D phase orb (`phaseNumber` or checkmark), `"فاز X"`, `phaseTitleFa`, `"تکمیل شد ✨"` or `"X از Y"`, slim progress bar.
  - `StageListItemCard`: Vertical timeline track + circular node (pulsing blue play node on active stage, gold star on completed, dark gold crown on `LOCKED_SUBSCRIPTION`, lock on other locked, sky-blue `orderIndex` on unplayed unlocked), avatar + LTR-isolated `characterName`, `62px` artwork thumbnail (`object-fit: cover; object-position: center 20%`), best-score/lock hint, and CTA chip (`"ادامه مکالمه"`, `"ویژه اشتراک"`, `"ورود به حساب"`, `"قفل"`, `"تکرار مرحله"`, `"شروع"`).
  - Bottom `IntersectionObserver` sentinel triggers `LOAD_MORE` automatically (`rootMargin: '240px'`) and displays a compact spinner when `isLoadingMore === true` or a retry pill if `loadMoreError` occurs.
- **Auto-scroll**: On initial page load completion, scroll smoothly (`behavior: 'smooth'`, `block: 'center'`) to the active current stage element (`data-active-stage="true"`) if present in the DOM.

## Risks / Trade-offs
- **Phase split across page boundary (`pageSize = 40`)**: If a phase spans stage 40 and 41, page 2 appends stages in the same `phaseNumber`. → Group stages by `phaseNumber` during render over the accumulated `stages` array so phases merge seamlessly as pages append.
- **`IntersectionObserver` in jsdom tests**: `IntersectionObserver` is not implemented natively in jsdom. → Guard `typeof IntersectionObserver !== 'undefined'` in `StageListScreen.tsx` and also support testing `LOAD_MORE` via scroll/sentinel or explicit fallback button when `loadMoreError` occurs.
