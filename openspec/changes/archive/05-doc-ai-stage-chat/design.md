# Design: AI Stage Chat & Evaluation

## Client (`feature/chat`)
- `ChatViewModel` manages `ChatUiState`: `chats`, `inputMode` (`ChatInputMode.VOICE` or text), `isModelSpeaking`, `currentlyPlayingUid`, `turnsCount`, `hintsUsedCount`, and sheet/dialog states (`ObjectiveSheet`, `ChatSettingsSheet`, `LanguageLevelSheet`, `HintConfirmDialog`, `FinishConversationDialog`, `ChatExitConfirmDialog`).

## Server (`stageRouting`, `progressRouting`)
- `/api/v2/stages/{stageId}/chat/stream` sets `NoCache`, `keep-alive`, and `X-Accel-Buffering: no`, streaming `StageChatStreamServerEvent` (`chunk`, `text_done`, `done`, `error`).
- `EvaluationRubricService.calculateRubric` computes `totalPenalties = grammarErrorsCount + hintsUsedCount`, returning `0` stars (`0` score) if `!objectiveCompleted`, or `3`/`2`/`1`/`0` stars (`100`/`85`/`70`/`50` score) for `0`/`1`/`2`/`3+` penalties.
