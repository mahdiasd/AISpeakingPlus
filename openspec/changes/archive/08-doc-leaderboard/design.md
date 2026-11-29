# Design: Leaderboard

## Client
- `LeaderboardViewModel` manages `LeaderboardUiState` (`isLoading`, `isRefreshing`, `leaderboard`, `errorMessage`) and loads `page = 1, pageSize = 50` via `GetJourneyLeaderboardUseCase`.
- `JourneyMapScreen` also presents `JourneyLeaderboardSheet` backed by `JourneyMapViewModel`.

## Server (`leaderboardRouting`)
- `GET /api/v2/leaderboard/journey` uses `authenticate(MyConstant.USER_JWT_NAME, optional = true)`, passing `currentUserId` when authenticated to `LeaderboardRepo.getLeaderboard`.
