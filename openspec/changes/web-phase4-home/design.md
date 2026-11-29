# Design: Web Phase 4 — Home Journey Screen & `/home` Route (`05-home`)

## Context
See `proposal.md` for motivation and scope. Currently:
- The Ktor server only exposes `GET /api/v2/stages` (returning every published stage) and `GET /api/v2/stages/{stageId}`.
- The React web client routes unauthenticated/authenticated/post-intro navigation to `/main`, which renders `MainPlaceholderPage`.
- `@aispeaking/domain` and `@aispeaking/api` currently only have `StageProgressRepository` (`syncGuestProgress` stub) and lack `Stage`, `StageApi`, `SubscriptionApi`, `LeaderboardApi`, and `LeitnerApi`.

## Goals / Non-Goals

**Goals:**
- Implement `GET /api/v2/stages/home?lookahead=2` in Ktor with full OpenAPI 3.0.3 `.describe` metadata and test coverage.
- Standardize React client routing on `/home` (and redirect `/main` -> `/home`).
- Build `@aispeaking/feature-home` with Clean Architecture + MVI parity to `JourneyMapScreen.kt`, `StageBriefingDialog.kt`, `RegisterBottomSheet.kt`, and `JourneyLeaderboardSheet.kt`.
- Deliver a responsive layout on desktop (`>= 768px`) and mobile (`< 768px`) using only the single existing portrait `backgroundUrl` asset (zero extra image generation).
- Implement strict buffer promotion + end-of-curriculum guard so completing the final stage informs the user cleanly without polling loops.

**Non-Goals:**
- Implementing paginated `/stages` (`06-stage-list` — handled in Phase 5), `/chat/:stageId` (`07-ai-stage-chat`), `/profile`, `/subscription`, `/leitner`, or `/leaderboard` full screens (Home navigates to placeholder routes for destinations not yet migrated, while `StageBriefingDialog`, `RegisterBottomSheet`, and `JourneyLeaderboardSheet` open in-place as overlays inside Home).

## Decisions

### 1. Backend Endpoint: `GET /api/v2/stages/home?lookahead=2`
- **Response DTO (`HomeStagesResponse`)**:
  ```kotlin
  @Serializable
  data class HomeStagesResponse(
      val currentTier: String,
      val totalStages: Int,
      val completedStagesCount: Int,
      val totalStarsEarned: Int,
      val hasMoreUpcoming: Boolean,
      val stages: List<StageSummaryResponse>
  )
  ```
- **Selection algorithm (`StageRepository.getHomeStages(userId, lookahead)`)**:
  - Clamp `lookahead` to `0..10` (default `2`).
  - Fetch published stages ordered by `orderIndex ASC` + user progress + active subscription on the server.
  - Find `activeIdx = allStages.indexOfFirst { (progressMap[id]?.stars ?: 0) == 0 }`; if `-1` (all completed), set `activeIdx = allStages.lastIndex` (or empty list if catalog is empty).
  - Slice `endExclusive = minOf(allStages.size, activeIdx + 1 + lookahead)` -> `window = allStages.subList(activeIdx, endExclusive)`.
  - Compute `hasMoreUpcoming = endExclusive < allStages.size`.
  - Compute `totalStages = allStages.size`, `completedStagesCount = count { stars > 0 }`, `totalStarsEarned = sumOf { stars }`.
- **Guest note**: For `GUEST` (`userId == null`), the server returns `activeIdx = 0` (`stages` 1..3). The React client merges `localGuestProgress` from `BrowserStorageAdapter` (`StorageKeys.GUEST_PROGRESS`), so if guest completed Stage 1 locally (`stars >= 1`), `useHomeController` automatically advances `currentStage` to Stage 2 (`LOCKED_REGISTRATION`) inside the 3-stage buffer!

### 2. Client Lookahead Buffer & End-of-Curriculum Guard (`useHomeController`)
- State tracks: `stagesBuffer: Stage[]`, `totalStages: number`, `completedStagesCount: number`, `totalStarsEarned: number`, `hasMoreUpcoming: boolean`, `viewingStage: Stage | null`.
- `currentStage` is derived from `viewingStage ?? first stage in stagesBuffer with stars === 0 ?? last stage in stagesBuffer`.
- `isAllStagesCompleted` is derived: `!isLoading && totalStages > 0 && !hasMoreUpcoming && completedStagesCount >= totalStages && currentStage !== null && (currentStage.userProgress?.stars ?? 0) > 0`.
- When returning to Home (e.g. window focus / navigation back from chat) or on local stage completion:
  - If `stagesBuffer` has an uncompleted stage (`stars === 0`), promote immediately without network fetch (or refresh silently only if `viewingStage` / auth tier changed).
  - If every stage in `stagesBuffer` is completed (`stars > 0`):
    - If `hasMoreUpcoming === true`, call `GET /api/v2/stages/home?lookahead=2` once (guarded by `inFlightRef`).
    - If `hasMoreUpcoming === false`, **do NOT call `/api/v2/stages/home` again**; render the completion banner (`"آفرین! تمام مراحل فعلی رو کامل کردی 🎉"`) inside Home while still permitting replay or opening `/stages`.

### 3. Single-Image Responsive Web & Mobile Design
- **Mobile (`< 768px`)**: Identical to `JourneyMapScreen.kt`: `100dvh` full-bleed `<img src={backgroundUrl} style={{ objectFit: 'cover', objectPosition: 'center 20%' }} />`, top `150px` scrim, bottom `50%` scrim, `TopHud` at top, `JourneyLeitnerEdgePill` pinned on edge above bottom card, `StageCard` anchored at bottom.
- **Desktop & Tablet (`>= 768px`)**: Uses the **same `backgroundUrl`** in a two-layer Apple Liquid Glass composition:
  - **Layer 1 (Ambient Backdrop)**: `<img src={backgroundUrl} />` filling `100vw x 100dvh` with `filter: blur(44px) saturate(1.25) scale(1.12)` and a theme-aware dark/light translucent scrim (`rgba(9,10,16,0.68)` in dark, `rgba(241,245,255,0.65)` in light).
  - **Layer 2 (Responsive Showcase Container, `max-width: 1080px`)**:
    - `TopHud` spans cleanly across the top of the showcase container (`max-width: 960px`).
    - Center stage splits into a balanced 2-column RTL grid (`minmax(320px, 420px)` portrait scene card with `aspect-ratio: 9/16` / `max-height: 76dvh` rounded `28px` glass frame keeping character faces un-cropped via `object-position: center 15%`, paired beside the glass `StageCard`, completion banner if applicable, and `JourneyLeitnerEdgePill` / Leitner entry card).

### 4. MVI Contract & Overlays (`@aispeaking/feature-home`)
- **`HomeContract.ts`**: `HomeUiState`, `HomeIntent` (`REFRESH_HOME`, `START_CURRENT_STAGE`, `STAGE_CLICKED`, `OPEN_STAGES_LIST`, `OPEN_PROFILE`, `OPEN_SUBSCRIPTION`, `OPEN_LEADERBOARD`, `OPEN_LEITNER`, `DISMISS_BRIEFING`, `START_MISSION`, `DISMISS_REGISTER`, `SEND_REGISTER_OTP`, `VERIFY_REGISTER_OTP`, `RESET_REGISTER_STEP`, `DISMISS_LEADERBOARD`, `RESET_TO_ACTIVE_STAGE`, `DISMISS_SNACKBAR`, `MARK_GUIDE_COMPLETED`), `HomeEffect` (`NAVIGATE_TO_CHAT`, `NAVIGATE_TO_STAGES_LIST`, `NAVIGATE_TO_PROFILE`, `NAVIGATE_TO_SUBSCRIPTION`, `NAVIGATE_TO_LEITNER`).
- **Overlays**:
  - `StageBriefingDialog.tsx`: Apple inset cards for `"هدفت توی این مکالمه"` & `"ماجرا و موقعیت"`, `"فعلاً نه"` & `"شروع گفتگو"`.
  - `RegisterBottomSheet.tsx`: 2-step OTP sheet (`POST /api/v2/auth/otp/send`, `POST /api/v2/auth/otp/verify`), calls `SyncGuestProgressUseCase` (`POST /api/v2/progress/sync`), reloads `GET /api/v2/stages/home?lookahead=2`, shows `"ثبت‌نام با موفقیت انجام شد و مرحله ۲ باز شد!"`.
  - `JourneyLeaderboardSheet.tsx`: Shows `currentUserRank` + top items from `GET /api/v2/leaderboard/journey`.
  - 2-step `journey_map` guide tooltip persisted in `localStorage` (`StorageKeys.GUIDE_COMPLETED_PREFIX + 'journey_map'`).

### 5. Route Standardization (`/home`)
- Register `/home` in `App.tsx` with lazy-loaded `HomeRoute.tsx` and `<Route path="/main" element={<Navigate to="/home" replace />} />`.
- Update `SplashRoute.tsx`, `IntroRoute.tsx`, and `LoginRoute.tsx` to navigate to `/home`.
- Add clean placeholder routes in `App.tsx` / `PlaceholderScreens.tsx` for `/stages`, `/profile`, `/subscription`, `/leitner`, and `/chat/:stageId` so every Home navigation target resolves smoothly without falling back to `*` (`/`).

## Risks / Trade-offs
- **Guest local progress sync across page reloads**: Guest progress saved in `localStorage` (`guest_stage_progress`) must be merged cleanly into `HomeStagesWindow` without overriding authenticated server progress once logged in. → Only merge `localGuestProgress` when `tier === 'GUEST'`, and clear `localGuestProgress` inside `StageProgressRepositoryImpl.syncGuestProgress()` after successful `/api/v2/progress/sync`.
- **Leitner endpoint query mismatch in legacy KMP client**: Legacy KMP `LeitnerRepositoryImpl.kt` queried `due=true`, whereas Ktor `LeitnerRouting.kt` reads `dueOnly=true` (and `/api/v2/leitner/stats` returns `dueCards`). → Call `GET /api/v2/leitner/stats` (or `/api/v2/leitner/cards?dueOnly=true`) in React `@aispeaking/api` so the due count badge is always accurate.
