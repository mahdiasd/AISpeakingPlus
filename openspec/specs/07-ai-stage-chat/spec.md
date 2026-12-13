# 07-ai-stage-chat Specification

## Purpose

Defines text and voice AI roleplay conversations per stage, including SSE streaming, grammar feedback, conversational hints, chat settings/objectives, and rubric evaluation.

## Requirements

### Requirement: Streaming and Turn-Based AI Stage Conversation
The server SHALL process stage dialogue turns on `POST /api/v2/stages/{stageId}/chat` and stream SSE events (`chunk`, `text_done`, `done`, `error`) on `POST /api/v2/stages/{stageId}/chat/stream` after enforcing stage access, returning AI reply, Persian translation, grammar feedback, `objectiveCompleted` flag, and optional `audioUrl`.

#### Scenario: Receiving streamed AI response in stage chat
- **WHEN** a user sends a text or transcribed voice message in `ChatScreen`
- **THEN** the server streams `chunk` deltas in real time, followed by `text_done` and `done` (including `audioUrl` and grammar feedback), and the client updates the chat bubble

### Requirement: Conversational Hint Generation
The server SHALL generate an English reply suggestion and Persian explanation on `POST /api/v2/stages/{stageId}/hint` based on stage history and `userLevel`, while the client tracks `hintsUsedCount` and displays `HintSuggestionCue`.

#### Scenario: Requesting a hint during conversation
- **WHEN** a user taps the hint action and confirms in `HintConfirmDialog`
- **THEN** the client increments `hintsUsedCount`, fetches the hint from the server, and renders it in `HintSuggestionCue`

### Requirement: Objectives, Chat Settings, and Rubric Evaluation
The system SHALL allow viewing stage objectives (`ObjectiveSheet`) and adjusting chat/language settings (`ChatSettingsSheet`, `LanguageLevelSheet`), and SHALL evaluate stage completion on `POST /api/v2/stages/{stageId}/evaluate` using `EvaluationRubricService` (`totalPenalties = grammarErrorsCount + hintsUsedCount`; 3 stars for 0 penalties, 2 for 1, 1 for 2, 0 for 3+ or incomplete objective).

#### Scenario: Completing a stage with zero penalties
- **WHEN** a user finishes with `objectiveCompleted = true`, 0 grammar errors, and 0 hints used
- **THEN** the server awards 3 stars and score 100, persists progress, and returns `unlockedNextStage = true`

#### Scenario: Ending conversation before completing the objective
- **WHEN** a user finishes the conversation with `objectiveCompleted = false`
- **THEN** the client SHALL NOT call `POST /api/v2/stages/{stageId}/evaluate`; it builds the 0-star, score-0 result locally with Persian guidance to complete the stage mission (nothing is persisted, since the server only saves progress when `objectiveCompleted = true`), and `FinishConversationDialog` shows `"تلاش از ابتدا"`, `"خروج بدون ثبت امتیاز"`, and the top close button (`بستن`) to resume chatting (without an `"ادامه گفتگو برای تکمیل هدف"` button)

#### Scenario: Evaluation request fails after completing the objective
- **WHEN** a user finishes with `objectiveCompleted = true` but `POST /api/v2/stages/{stageId}/evaluate` fails (network error, timeout, or non-success response)
- **THEN** the client computes a provisional rubric result locally, marks it as not persisted (`persisted = false`), and shows the Persian message that the result was not saved and should be retried, instead of claiming success

### Requirement: English-Only Chat Input
The chat input SHALL accept only English text; Persian/Arabic script characters (U+0600–U+06FF, U+0750–U+077F, U+FB50–U+FDFF, U+FE70–U+FEFF) SHALL be stripped from typed or pasted text and a short hint shown.

#### Scenario: Typing Persian text
- **WHEN** the user types or pastes Persian characters into the chat input
- **THEN** those characters are not added to the message text
