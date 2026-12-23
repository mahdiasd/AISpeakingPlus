# 10-leaderboard Specification

## Purpose

Defines the learning journey leaderboard ranked by total earned stars, including paginated retrieval from the server and display in a dedicated standalone screen (`/leaderboard`) with a glassmorphic design matching the Compose layout structure.

## Requirements

### Requirement: Paginated Journey Leaderboard Retrieval
The server SHALL expose `GET /api/v2/leaderboard/journey` with optional JWT authentication and `page` (default 1) and `pageSize` (default 20) query parameters, returning users ranked by `totalStars` alongside the authenticated user's rank in `LeaderboardResponse`.

#### Scenario: Fetching paginated leaderboard rankings
- **WHEN** the client sends `GET /api/v2/leaderboard/journey?page=1&pageSize=50`
- **THEN** the server returns users ordered by total stars along with the current user's rank when authenticated

### Requirement: Dedicated Leaderboard Screen Display
The client SHALL navigate directly to and render the leaderboard in a dedicated standalone `LeaderboardScreen` (`/leaderboard`, via `LeaderboardViewModel`), following the Compose layout structure (top bar, top-3 podium, ranked list for 4+, and pinned current-user standing bar) with a glassmorphic (`GlassCard`) visual style, supporting refresh and network error feedback. Clicking any stars/leaderboard trigger (such as `StarsBadgeButton` on `/home` or `/stages`) MUST navigate to `/leaderboard` rather than opening an in-page modal or sheet.

#### Scenario: Loading and refreshing the leaderboard
- **WHEN** a user opens `LeaderboardScreen` or triggers `isRefresh = true`
- **THEN** `LeaderboardViewModel` logs `EVENT_LEADERBOARD_OPENED`, fetches rankings via `GetJourneyLeaderboardUseCase`, and renders the ranked list

#### Scenario: Navigating to the dedicated leaderboard screen from a stars badge
- **WHEN** the user clicks the stars badge (`StarsBadgeButton`) on `/home` or `/stages`
- **THEN** the client navigates directly to `/leaderboard` without opening a modal dialog or bottom sheet

#### Scenario: Displaying network error and retrying
- **WHEN** `GetJourneyLeaderboardUseCase` fails while no cached leaderboard is loaded
- **THEN** the client displays the Persian error state with a retry button that re-invokes `GetJourneyLeaderboardUseCase`

#### Scenario: Guest user viewing the leaderboard
- **WHEN** an unauthenticated guest user navigates to `/leaderboard`
- **THEN** the client fetches `GET /api/v2/leaderboard/journey` without triggering a `401` failure, hides the personal rank bar when `currentUserRank` is null, and renders the Top 3 podium and Rank 4+ list cleanly in RTL/BiDi layout
