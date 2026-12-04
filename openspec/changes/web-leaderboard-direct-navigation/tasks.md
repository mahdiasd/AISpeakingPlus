# Tasks

## 1. Remove Legacy Leaderboard Sheet & Wire Navigation in Home

- [x] 1.1 Delete `JourneyLeaderboardSheet.tsx`, remove its export from `index.ts` and render from `HomeScreen.tsx`, and update `HomeContract.ts` and `useHomeController.ts` to emit `NAVIGATE_TO_LEADERBOARD` on `OPEN_LEADERBOARD`
- [x] 1.2 Update `HomeRoute.tsx` to navigate to `/leaderboard` on `NAVIGATE_TO_LEADERBOARD` and update `HomeScreen.test.tsx`

## 2. Wire Stars Badge Navigation in StageList

- [x] 2.1 Add `OPEN_LEADERBOARD` intent and `NAVIGATE_TO_LEADERBOARD` effect to `StageListContract.ts`, `useStageListController.ts`, and `StageListScreen.tsx` (`StarsBadgeButton` `onClick`), and handle it in `StageListRoute.tsx`
- [x] 2.2 Update/verify `StageList` unit tests

## 3. Verification & Deploy

- [x] 3.1 Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors
- [x] 3.2 Run Playwright verification confirming clicking the stars badge on `/home` and `/stages` navigates to `/leaderboard` with no dialog/sheet
- [x] 3.3 Commit, push to `develop`, and deploy `web/apps/client-app/dist/` to staging server
