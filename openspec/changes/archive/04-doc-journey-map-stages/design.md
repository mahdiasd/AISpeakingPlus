# Design: Journey Map & Stages

## Client
- `JourneyMapUiState` computes `currentStage` (either `viewingStage`, first stage with `stars == 0`, or last stage), `totalStarsEarned`, and `pastStages`.
- `RegisterBottomSheet` supports 2-step in-app OTP registration (`registerStep` 1 & 2) with `SyncGuestProgressUseCase`.
- `StagesListViewModel` loads stages via `GetStagesUseCase(tier)` and sorts by `orderIndex`.

## Server
- `GET /api/v2/stages` uses optional JWT auth, enforces `enforceNotSuspended`, and returns `StageCatalogResponse`.
- `GET /api/v2/stages/{stageId}` enforces `enforceStageAccess` (`401` for auth-required stages, `402` for subscription-gated stages) and returns `StageDetailResponse`.
