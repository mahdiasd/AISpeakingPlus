# Design: Web Phase 7 — Standalone Leaderboard Screen (`10-leaderboard`)

## Context
See `proposal.md` for motivation.
On the React web client (`web/`), the Domain (`JourneyLeaderboard`, `LeaderboardEntry`, `LeaderboardRepository`, `GetJourneyLeaderboardUseCase`) and API Client (`LeaderboardApi`, `LeaderboardRepositoryImpl`, `leaderboardDto.ts`) layers are already implemented and wired into `web/apps/client-app/src/di/container.ts`. `JourneyLeaderboardSheet.tsx` inside `@aispeaking/feature-home` provides a compact quick-view sheet on `/home`, while the full-screen `LeaderboardScreen` (matching `feature/main/src/commonMain/kotlin/ir/aispeaking/main/leaderboard/LeaderboardScreen.kt`) is missing.

## Goals / Non-Goals

**Goals:**
- Deliver `@aispeaking/feature-leaderboard` (`web/packages/features/leaderboard`) following Clean Architecture + MVI (`LeaderboardContract.ts`, `useLeaderboardController.ts`, `LeaderboardScreen.tsx`).
- Achieve visual and functional parity with `LeaderboardScreen.kt`:
  - Sticky RTL header with `AppBackButton` (start/right), centered title `جدول برترین‌ها`, and refresh action button (`RefreshIcon`).
  - Tiered Top 3 Podium (Gold #1 center, Silver #2, Bronze #3) with `GameAvatar` + `resolveProfileAvatarUrl`, medal badges, display name (BiDi-isolated), and star count.
  - Glass card container for Rank 4+ entries (`LeaderboardRankRow`) showing Persian rank number (`toFaDigits`), `GameAvatar`, display name, completed stages count, and star count.
  - Sticky bottom `CurrentUserStandingBar` shown only when `currentUserRank` is present and `currentUserRank.rank > 3`.
  - Loading, empty, and error-with-retry states.
- Wire lazy-loaded `/leaderboard` route (`LeaderboardRoute.tsx`) in `web/apps/client-app/src/App.tsx`.

**Non-Goals:**
- Modifying backend `GET /api/v2/leaderboard/journey` or `LeaderboardRepositoryImpl`.
- Adding infinite scroll / multi-page pagination beyond `page = 1, pageSize = 50` (matches `LeaderboardViewModel.kt`).
- Touching Android/KMP Compose UI.

## Decisions

1. **Isolated Feature Package (`@aispeaking/feature-leaderboard`)**
   - **Decision**: Create `web/packages/features/leaderboard` depending only on `@aispeaking/domain` and `@aispeaking/ui`, matching `stage-list`, `home`, and `profile`.
   - **Rationale**: Enforces `AGENTS.md` rule prohibiting cross-feature imports and keeps `/leaderboard` code-split via `React.lazy`.

2. **Reusing Existing `@aispeaking/ui` Primitives**
   - **Decision**: Reuse `AppBackButton`, `AppLoadingIndicator`, `GameAvatar`, `GameButton`, `GameText`, `GlassPanel`, `RefreshIcon`, `StarIcon`, `resolveProfileAvatarUrl`, and `toFaDigits` directly from `@aispeaking/ui`.
   - **Rationale**: Avoids duplicating avatar rendering, loading indicators, or Persian digit formatting; `RefreshIcon` is already exported from `@aispeaking/ui`.

3. **MVI State & Refresh Concurrency Guard**
   - **Decision**: `useLeaderboardController` mirrors `useProfileController` and `LeaderboardViewModel.kt`: tracks `isLoading`, `isRefreshing`, `leaderboard`, and `errorMessage`; uses an `isFetchingRef` guard to prevent overlapping requests; fires `EVENT_LEADERBOARD_OPENED` via optional `onAnalyticsEvent` callback.
   - **Rationale**: Keeps controller pure, testable with Vitest, and free of React Router / DOM coupling.

4. **RTL & BiDi Safety**
   - **Decision**: Root `<main dir="rtl">`, `AppBackButton` at top-right (`start`), and `dir="ltr"` + `unicode-bidi: isolate` on user display names (`entry.displayName`) so Latin/mixed usernames render without punctuation corruption.
   - **Rationale**: Complies with `AGENTS.md` BiDi guidelines.

## Risks / Trade-offs
- **Podium with fewer than 3 entries**: If the API returns 0, 1, or 2 entries, `TopThreePodium` must gracefully render empty/placeholder slots or hide missing ranks without crashing → Handle `first`/`second`/`third` as `LeaderboardEntry | null` and test 0/1/2/3+ entries in Vitest.
- **No `currentUserRank` in guest mode**: Guests receive `currentUserRank: null` → `showCurrentUserBar` evaluates to `false`, hiding the sticky bottom bar cleanly.
