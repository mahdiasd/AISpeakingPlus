# Proposal: Placement Test

## Why

The stratified 20-question English placement test (A1–C1) for evaluating user proficiency, updating profile level, and reviewing answers is implemented across `feature/profile/placement` and the server and needs an OpenSpec baseline.

## What Changes

- **Session Generation (`GET /api/v2/placement/questions`)**: Selects 4 random questions per CEFR level (`A1`–`C1`, 20 total) from `PlacementQuestionsTable`, shuffles options, stores `sess_<UUID>` in `PlacementSessionsTable`, and omits answer keys (optional JWT auth).
- **Quiz UI (`PlacementTestScreen`, `PlacementTestViewModel`)**: Supports paged navigation (`QuestionSlideCard`, `PlacementProgressBar`), option selection (`OptionSelectableCard`), `PlacementExitConfirmDialog`, and `PlacementEarlyFinishDialog`.
- **CEFR Evaluation & Review (`POST /api/v2/placement/evaluate`)**: Computes score percentage and CEFR level, updates `UserTable.languageLevel` for logged-in users, and returns `PlacementResultView` + `QuestionReviewDialog` items.

## Capabilities

### New Capabilities
- `10-placement-test`: Stratified 20-question session generation, paged quiz with early finish, CEFR evaluation, and question review.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/profile/placement/` (`PlacementTestScreen`, `PlacementTestViewModel`, `PlacementTestContract`, `component/*`, `PlacementTestViewModelTest`)
- **Server**: `server/.../feature/placement/` (`placementRouting.kt`, `PlacementEvaluationService.kt`, `PlacementTables.kt`, `PlacementServerDtos.kt`)
