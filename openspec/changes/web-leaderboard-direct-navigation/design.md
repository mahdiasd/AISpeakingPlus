# Design: Direct `/leaderboard` Navigation

## Context
See `proposal.md`. `HomeScreen` currently still renders `JourneyLeaderboardSheet` when `OPEN_LEADERBOARD` is dispatched, and `StageListScreen` renders `StarsBadgeButton` without an `onClick` handler.

## Goals / Non-Goals
**Goals:**
- Remove `JourneyLeaderboardSheet.tsx` and all leaderboard-fetching state from `@aispeaking/feature-home`.
- Emit `NAVIGATE_TO_LEADERBOARD` from both `@aispeaking/feature-home` and `@aispeaking/feature-stage-list` when the stars icon is clicked, routing to `/leaderboard` in `HomeRoute.tsx` and `StageListRoute.tsx`.

**Non-Goals:**
- Modifying `LeaderboardScreen` (`/leaderboard`) or backend endpoints.

## Decisions
- Delete `JourneyLeaderboardSheet.tsx` cleanly rather than leaving dead code.
- Remove `getJourneyLeaderboardUseCase` from `UseHomeControllerDeps` so Home does not carry an unused dependency.
