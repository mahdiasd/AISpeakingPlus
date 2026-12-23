# Proposal: Web Phase 7 — Standalone Leaderboard Screen (`10-leaderboard`)

## Why
While the React web client already includes `GetJourneyLeaderboardUseCase` (`@aispeaking/domain`), `LeaderboardApi`/`LeaderboardRepositoryImpl` (`@aispeaking/api`), and the quick-view `JourneyLeaderboardSheet` on `/home`, it lacks the dedicated full-screen `LeaderboardScreen` parity experience defined in `openspec/specs/10-leaderboard/spec.md` and `LeaderboardScreen.kt` (Top 3 tiered podium, rank 4+ list, sticky current-user standing bar, refresh/retry handling, and direct route `/leaderboard`). Implementing `@aispeaking/feature-leaderboard` completes the `10-leaderboard` capability on web and gives learners a dedicated, shareable ranking page.

## What Changes
- **Leaderboard Feature Package (`@aispeaking/feature-leaderboard`)**:
  - Create `web/packages/features/leaderboard` with Clean Architecture + MVI (`LeaderboardContract.ts`, `useLeaderboardController.ts`, `LeaderboardScreen.tsx`, `LeaderboardScreen.css`) and modular subcomponents (`TopThreePodium`, `PodiumPlaceCard`, `LeaderboardRankRow`, `CurrentUserStandingBar`).
  - Support loading state, error state with retry (`REFRESH`), empty state, Top 3 podium (Gold #1 center, Silver #2, Bronze #3), Rank 4+ scrollable glass list, and sticky bottom current-user standing bar (shown when the authenticated user is outside the Top 3).
  - Support both authenticated and guest sessions without triggering `401` errors (reusing `GET /api/v2/leaderboard/journey?page=1&pageSize=50`, which accepts optional JWT authentication).
- **Design System (`@aispeaking/ui`)**:
  - Export any missing Leaderboard UI icon (e.g., `RefreshIcon` if not already exported; reuse `AppBackButton`, `AppLoadingIndicator`, `GameAvatar`, `GameButton`, `GameText`, `GlassPanel`, `StarIcon`, `resolveProfileAvatarUrl`, `toFaDigits`).
- **Client App (`@aispeaking/client-app`)**:
  - Add `@aispeaking/feature-leaderboard` dependency and lazy-loaded `LeaderboardRoute.tsx` at `/leaderboard` in `App.tsx`, wired to `appContainer.getJourneyLeaderboardUseCase`.
  - Optionally link from `JourneyLeaderboardSheet` ("مشاهده جدول کامل") or `/home` / `/stages` if desired without breaking existing sheet behavior.

## Capabilities

### New Capabilities
<!-- None — implements existing 10-leaderboard specification on the React web client. -->

### Modified Capabilities
- `10-leaderboard`: Implement the standalone React web client `LeaderboardScreen` (`@aispeaking/feature-leaderboard`) at `/leaderboard`, including Top 3 podium, Rank 4+ list, sticky current-user standing bar, refresh/retry, and RTL/BiDi layout parity with `LeaderboardScreen.kt`.

## Impact
- **New package**: `web/packages/features/leaderboard` (`@aispeaking/feature-leaderboard`).
- **Updated web packages**: `web/packages/design-system` (only if `RefreshIcon` is missing), `web/apps/client-app` (`package.json`, `App.tsx`, `routes/LeaderboardRoute.tsx`), and `web/packages/features/home` (optional "مشاهده کامل" link if included).
- **Reused unchanged**: `web/packages/domain` (`GetJourneyLeaderboardUseCase`, `JourneyLeaderboard`, `LeaderboardEntry`) and `web/packages/api-client` (`LeaderboardApi`, `LeaderboardRepositoryImpl`) already exist and are wired in `container.ts`.
- **No backend changes required**: `GET /api/v2/leaderboard/journey` already exists in Ktor.
- **No changes** to Android/KMP Compose UI (`feature/main/.../leaderboard/`).
