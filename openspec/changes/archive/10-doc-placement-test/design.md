# Design: Placement Test

## Client (`feature/profile/placement`)
- `PlacementTestViewModel` uses `GetPlacementQuestionsUseCase` and `SubmitPlacementTestUseCase`, handling `PlacementTestUiEvent` (`SelectOption`, `PageChanged`, `NextQuestion`, `PreviousQuestion`, `SubmitTest`, `RetryLoad`, `RetakeTest`, `ToggleReviewDialog`, exit/early-finish dialogs).

## Server (`feature/placement`)
- `placementRouting` exposes `/api/v2/placement/questions` (`GET`) and `/api/v2/placement/evaluate` (`POST`) with `authenticate(MyConstant.USER_JWT_NAME, optional = true)`.
- `PlacementEvaluationService.evaluateSession` assigns `C1` (>=85% & C1>=3), `B2` (>=70% & B2>=3), `B1` (>=55% & B1>=2), `A2` (>=35% & A2>=2), else `A1`, updates `PlacementSessionsTable` (`isCompleted = true`) and `UserTable.languageLevel`, and returns itemized `reviewItems`.
