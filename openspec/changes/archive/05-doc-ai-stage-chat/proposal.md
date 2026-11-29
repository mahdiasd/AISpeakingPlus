# Proposal: AI Stage Chat & Evaluation

## Why

Interactive text and voice roleplay with AI characters—including SSE streaming, grammar feedback, conversational hints, objective tracking, and rubric-based star evaluation—is implemented across `feature/chat` and the server and needs an OpenSpec baseline.

## What Changes

- **Streaming & Turn-Based Chat (`POST /api/v2/stages/{stageId}/chat`, `/chat/stream`)**: Streams SSE events (`chunk`, `text_done`, `done`, `error`) with AI reply, Persian translation, grammar error feedback, `objectiveCompleted`, and `audioUrl`.
- **Hints, Objectives & Settings**: Displays `ObjectiveSheet`, `ChatSettingsSheet`, `LanguageLevelSheet`, and generates contextual hints on `POST /api/v2/stages/{stageId}/hint` (`HintConfirmDialog`, `HintSuggestionCue`).
- **Rubric Evaluation (`POST /api/v2/stages/{stageId}/evaluate`)**: Computes penalties (`grammarErrorsCount + hintsUsedCount`), awards 0–3 stars and score (`100`/`85`/`70`/`50`/`0`) via `EvaluationRubricService`, and persists progress in `StageProgressRepo`.

## Capabilities

### New Capabilities
- `05-ai-stage-chat`: AI stage dialogue (SSE & turn-based), grammar feedback, hints, objectives/settings, and rubric evaluation.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/chat/` (`ChatViewModel`, `ChatScreen`, components, dialogs, sheets)
- **Server**: `server/.../feature/stage/`, `server/.../feature/stage_progress/`
