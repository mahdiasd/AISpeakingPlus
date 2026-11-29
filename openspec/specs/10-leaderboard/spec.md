# 10-leaderboard Specification

## Purpose

Defines the learning journey leaderboard ranked by total earned stars, including paginated retrieval from the server and display in both the standalone screen and journey map sheet.

## Requirements

### Requirement: Paginated Journey Leaderboard Retrieval
The server SHALL expose `GET /api/v2/leaderboard/journey` with optional JWT authentication and `page` (default 1) and `pageSize` (default 20) query parameters, returning users ranked by `totalStars` alongside the authenticated user's rank in `LeaderboardResponse`.

#### Scenario: Fetching paginated leaderboard rankings
- **WHEN** the client sends `GET /api/v2/leaderboard/journey?page=1&pageSize=50`
- **THEN** the server returns users ordered by total stars along with the current user's rank when authenticated

### Requirement: Leaderboard Screen and Journey Sheet Display
The client SHALL render the leaderboard both in `LeaderboardScreen` (via `LeaderboardViewModel`) and inside `JourneyLeaderboardSheet` on the journey map, supporting pull-to-refresh and network error feedback.

#### Scenario: Loading and refreshing the leaderboard
- **WHEN** a user opens `LeaderboardScreen` or triggers `isRefresh = true`
- **THEN** `LeaderboardViewModel` logs `EVENT_LEADERBOARD_OPENED`, fetches rankings via `GetJourneyLeaderboardUseCase`, and renders the ranked list
