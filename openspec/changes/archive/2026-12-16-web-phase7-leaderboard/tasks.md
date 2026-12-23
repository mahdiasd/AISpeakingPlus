# Tasks: Web Phase 7 — Standalone Leaderboard Screen (`10-leaderboard`)

## 1. Leaderboard Feature Package Setup (`@aispeaking/feature-leaderboard`)

- [x] 1.1 Scaffold `web/packages/features/leaderboard` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `src/testSetup.ts`, `src/index.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui`, and verify workspace resolution (`pnpm --dir web install --offline`) and `pnpm --dir web --filter @aispeaking/feature-leaderboard typecheck`.

## 2. MVI Contract & Controller

- [x] 2.1 Implement `LeaderboardContract.ts` (`LeaderboardUiState`, `LeaderboardIntent`, `LeaderboardEffect`, `LeaderboardAnalyticsHandler`) and `useLeaderboardController.ts` (fetching `page = 1, pageSize = 50` via `GetJourneyLeaderboardUseCase`, `isFetchingRef` guard, refresh/retry support, and `EVENT_LEADERBOARD_OPENED` analytics callback), and verify unit tests for initial load, refresh, and error/retry pass.

## 3. Leaderboard UI Components & Screen

- [x] 3.1 Implement `TopThreePodium.tsx` (Gold #1 center, Silver #2, Bronze #3 using `GameAvatar` + `resolveProfileAvatarUrl`, medal badges, BiDi-isolated display names, and star counts) and `LeaderboardRankRow.tsx` (rank 4+ row with `toFaDigits`, `GameAvatar`, completed stages, and stars), handling 0/1/2/3+ entries gracefully.
- [x] 3.2 Implement `CurrentUserStandingBar.tsx` (sticky bottom bar shown only when `currentUserRank` exists and `rank > 3`) and `LeaderboardScreen.tsx` / `LeaderboardScreen.css` (RTL sticky header with `AppBackButton` + `RefreshIcon`, loading state, error+retry state, empty state, Top 3 podium, Rank 4+ glass list, and sticky bottom bar), and verify unit tests in `web/packages/features/leaderboard/src/__tests__/LeaderboardScreen.test.tsx` pass (`pnpm --dir web --filter @aispeaking/feature-leaderboard test`).

## 4. Client App Wiring (`@aispeaking/client-app`)

- [x] 4.1 Add `@aispeaking/feature-leaderboard` to `web/apps/client-app/package.json`, create lazy-loaded `web/apps/client-app/src/routes/LeaderboardRoute.tsx` wired to `appContainer.getJourneyLeaderboardUseCase`, and register `/leaderboard` in `web/apps/client-app/src/App.tsx`; verify `pnpm --dir web --filter @aispeaking/client-app typecheck` passes.

## 5. Integration & Browser Verification

- [x] 5.1 Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero TypeScript, test, or Vite build errors.
- [x] 5.2 Verify `/app/leaderboard` in Playwright at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes for guest mode (zero `401` errors, sticky user bar hidden when `currentUserRank` is null) and authenticated/mocked data (Top 3 podium, Rank 4+ list, sticky user bar for rank > 3, refresh/retry, RTL/BiDi layout, and zero `console.error`/`pageerror`).
