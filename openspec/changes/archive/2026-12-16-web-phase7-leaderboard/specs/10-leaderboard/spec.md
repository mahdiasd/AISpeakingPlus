# Spec Delta: `10-leaderboard`

## MODIFIED Requirements

### Requirement: Leaderboard Screen and Journey Sheet Display
The client SHALL render the leaderboard both in `LeaderboardScreen` (via `LeaderboardViewModel` on KMP and `useLeaderboardController` at `/leaderboard` on React web) and inside `JourneyLeaderboardSheet` on the journey map, supporting pull-to-refresh / manual refresh and network error feedback with retry. On React web, `LeaderboardScreen` SHALL present the Top 3 learners on a tiered podium (Gold #1 center, Silver #2, Bronze #3), ranks 4+ in a scrollable glass list, and a sticky current-user standing bar at the bottom when the authenticated user is ranked outside the Top 3.

#### Scenario: Loading and refreshing the leaderboard
- **WHEN** a user opens `LeaderboardScreen` or triggers `isRefresh = true` (or clicks retry/refresh)
- **THEN** the controller logs `EVENT_LEADERBOARD_OPENED`, fetches rankings via `GetJourneyLeaderboardUseCase` (`page = 1, pageSize = 50`), and renders the Top 3 podium, Rank 4+ list, and sticky current-user standing bar (when outside Top 3)

#### Scenario: Displaying network error and retrying
- **WHEN** `GetJourneyLeaderboardUseCase` fails while no cached leaderboard is loaded
- **THEN** the client displays the Persian error state with a retry button that re-invokes `GetJourneyLeaderboardUseCase`

#### Scenario: Guest user viewing the leaderboard
- **WHEN** an unauthenticated guest user navigates to `/leaderboard`
- **THEN** the client fetches `GET /api/v2/leaderboard/journey` without triggering a `401` failure, hides the personal rank bar when `currentUserRank` is null, and renders the Top 3 podium and Rank 4+ list cleanly in RTL/BiDi layout
