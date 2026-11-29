# Proposal: Leaderboard

## Why

The learning journey leaderboard—ranking users by total earned stars and accessible via both a dedicated screen (`LeaderboardScreen`) and an in-map sheet (`JourneyLeaderboardSheet`)—is implemented and needs an OpenSpec baseline.

## What Changes

- **Leaderboard Endpoint (`GET /api/v2/leaderboard/journey`)**: Returns paginated rankings (`page`, `pageSize`) ordered by `totalStars` along with `currentUserRank` for optional JWT auth.
- **Client UI (`LeaderboardScreen`, `JourneyLeaderboardSheet`)**: Renders top-3 podium and ranked list with pull-to-refresh (`isRefreshing`) and error handling.

## Capabilities

### New Capabilities
- `08-leaderboard`: Paginated star-based journey leaderboard and in-app/sheet rendering.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/main/leaderboard/` (`LeaderboardScreen`, `LeaderboardViewModel`), `feature/main/JourneyLeaderboardSheet.kt`, `JourneyMapViewModel.kt`
- **Server**: `server/.../feature/leaderboard/` (`leaderboardRouting.kt`, `LeaderboardRepo.kt`, `LeaderboardDtos.kt`)
