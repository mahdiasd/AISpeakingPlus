# Proposal: Direct `/leaderboard` Navigation & Removal of In-Page Leaderboard Sheet

## Why

The standalone `/leaderboard` page (`@aispeaking/feature-leaderboard`) is already implemented, but clicking the gold stars badge (`StarsBadgeButton`) on `/home` still opens the legacy in-page `JourneyLeaderboardSheet` dialog instead of navigating to `/leaderboard`, and the stars badge on `/stages` has no click handler. All stars/leaderboard triggers must navigate directly to `/leaderboard`, and the legacy dialog must be removed.

## What Changes

- **Home (`@aispeaking/feature-home`)**:
  - Remove `JourneyLeaderboardSheet` and all leaderboard sheet/loading/fetch state (`showLeaderboardSheet`, `isLeaderboardLoading`, `leaderboard`, `DISMISS_LEADERBOARD`, `getJourneyLeaderboardUseCase`) from `HomeContract.ts`, `useHomeController.ts`, `HomeScreen.tsx`, `index.ts`, and `HomeRoute.tsx`.
  - Add `NAVIGATE_TO_LEADERBOARD` to `HomeEffect` and emit it when `OPEN_LEADERBOARD` is triggered.
- **Stage List (`@aispeaking/feature-stage-list`)**:
  - Add `OPEN_LEADERBOARD` to `StageListIntent` and `NAVIGATE_TO_LEADERBOARD` to `StageListEffect`, and wire `StarsBadgeButton`'s `onClick` to navigate to `/leaderboard`.
- **Client App (`@aispeaking/client-app`)**:
  - Handle `NAVIGATE_TO_LEADERBOARD` in `HomeRoute.tsx` and `StageListRoute.tsx` by calling `navigate('/leaderboard')`.

## Capabilities

### Modified Capabilities
- `05-home`: Top HUD gold stars pill navigates directly to `/leaderboard` instead of opening an in-page sheet.
- `10-leaderboard`: Any stars/leaderboard entry point (`/home`, `/stages`) navigates directly to `/leaderboard` without opening a modal/sheet.

## Impact

- **Updated web packages**: `web/packages/features/home`, `web/packages/features/stage-list`, `web/apps/client-app`.
- **Updated OpenSpec docs**: `openspec/specs/05-home/spec.md`, `openspec/specs/05-home/spec-fa.md`, `openspec/specs/10-leaderboard/spec.md`, `openspec/specs/10-leaderboard/spec-fa.md`.
