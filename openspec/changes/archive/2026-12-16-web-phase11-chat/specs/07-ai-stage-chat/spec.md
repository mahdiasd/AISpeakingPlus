# Spec Delta: 07-ai-stage-chat (React Web AI Stage Chat)

## ADDED Requirements

### Requirement: React Web Stage Initialization, Access Guard, and AI Starter Greeting
On `/chat/:stageId`, the web client SHALL fetch user level (`GET /api/v2/auth/me` if authenticated, else `"A1"`) and stage detail (`GET /api/v2/stages/{stageId}`). If `stage.initialSpeaker == "Model"`, the client SHALL immediately initiate `POST /api/v2/stages/{stageId}/chat/stream` with `message: null` and `history: []`.

#### Scenario: Loading a stage where the AI character speaks first
- **WHEN** the user opens `/chat/{stageId}` for a stage with `initialSpeaker == "Model"`
- **THEN** the client renders `"در حال آماده‌سازی گفتگو…"` while loading, then renders an AI bubble with 4-dot `IridescentTypingDots` and streams the opening greeting via SSE

#### Scenario: Loading a stage where the user speaks first
- **WHEN** the user opens `/chat/{stageId}` for a stage with `initialSpeaker != "Model"` and `chats` is empty
- **THEN** the client displays the centered `YourTurnState` glass card with the character avatar, `"نوبت توئه!"`, and `"$characterName منتظرته! اولین جمله رو به انگلیسی بگو تا شروع کنیم."`

#### Scenario: Handling stage load or starter stream failure
- **WHEN** `GET /api/v2/stages/{stageId}` fails (e.g., `401`, `402`, `403`, `404`, or network error) or the starter AI stream fails with zero accumulated text
- **THEN** the client renders `StageLoadErrorState` with a Coral header (`"خطا در باز کردن مرحله"` or `"خطا در شروع گفتگو"`), Persian error text, `"تلاش مجدد"`, and `"بازگشت"`

### Requirement: React Web 2026 Apple Liquid Glass Scene, Responsive Backdrop, and Toolbar
The web client SHALL render `/chat/:stageId` in RTL (`dir="rtl"`) over `stage.backgroundUrl` with dark/light vignette scrims (plus an ambient blurred backdrop on desktop `>= 768px` centering the chat column without horizontal overflow) and a floating `ChatToolbar` containing `"هدف مرحله"`, the stage title + `"سطح {userLevel}"` capsule, and Gold `"پایان"` / `"در حال بررسی"` button.

#### Scenario: Rendering ChatToolbar and opening Objective or Language Level sheets
- **WHEN** the user taps `"هدف مرحله"` or taps the stage title/level capsule in `ChatToolbar`
- **THEN** `"هدف مرحله"` opens `ObjectiveSheet` (`"هدف تو در این مرحله"` in Serene Cyan/Azure and `"ماجرا چیست؟"` in Gold), and tapping the stage capsule opens `LanguageLevelSheet` explaining the active CEFR `userLevel` and `"صفحه پروفایل ← بخش سطح زبان انگلیسی ← دکمه تغییر"`

#### Scenario: Responsive mobile and desktop chat layout
- **WHEN** `/chat/:stageId` is viewed on mobile (`390x844`) or desktop (`1280x900`) in dark or light theme
- **THEN** the viewport uses `100dvh` with `safe-area-inset` padding, preserves character framing without stretching the portrait `backgroundUrl`, keeps zero horizontal overflow, and constrains transcript bubbles and footer cleanly

### Requirement: React Web Conversation Bubbles, Grammar Feedback, and Action Row
The transcript viewport SHALL render LTR (`dir="ltr"`) messages: `UserChatItem` in an Azure-Indigo glass bubble with a 50%-straddling bottom-right badge (`"بررسی گرامر…"`, `"گرامرت درسته!"`, or `"نکته گرامری"` connected via `CurvedDashLine` to Champagne Gold `GrammarTipCard`), and `AiChatItem` with typewriter streaming, expandable RTL Persian translation, and 4 actions (`پخش`/`توقف`, `ترجمه`, `دیکشنری`, copy icon).

#### Scenario: Streaming an AI reply and displaying grammar feedback on user bubble
- **WHEN** the user sends a message and `POST /api/v2/stages/{stageId}/chat/stream` emits `chunk`, `text_done`, and `done`
- **THEN** `UserChatItem` transitions from `"بررسی گرامر…"` to `"گرامرت درسته!"` or `"نکته گرامری"` + `GrammarTipCard`, while `AiChatItem` streams text smoothly and unlocks the footer immediately on `text_done`

#### Scenario: Toggling Persian translation and copying AI message text
- **WHEN** the user taps `ترجمه` or the copy icon button on an `AiChatItem`
- **THEN** `ترجمه` toggles the inline RTL Persian translation below a subtle divider, and copy writes `chat.message` to the clipboard while showing a 2-second top toast `"متن پیام در کلیپ‌بورد کپی شد"`

#### Scenario: Recovering from failed message send
- **WHEN** SSE streaming fails before `done`
- **THEN** the client marks the user message `Failed`, removes the pending AI placeholder, decrements `turnsCount`, unlocks input, and shows the Coral retry chip `"ارسال نشد؛ دوباره تلاش کن"`

### Requirement: React Web Smart Turn-Aware Auto-Scroll
The chat transcript SHALL automatically scroll to the bottom anchor when a user sends a message, grammar feedback expands, AI chunks stream, AI finishes speaking, input switches to `TEXT`, or the virtual keyboard opens, while pausing auto-scroll if the user manually scrolls upward during the current turn.

#### Scenario: Pausing and resuming auto-scroll on user scroll
- **WHEN** the user scrolls away from the bottom during an AI turn
- **THEN** incoming streaming chunks do not hijack scroll position until the user scrolls back to the bottom or starts a new turn

### Requirement: React Web Conversational Hint Flow
Tapping the dock lamp button SHALL open `HintConfirmDialog` (explaining star penalties and showing `hintsUsedCount` if `> 0`); confirming SHALL call `POST /api/v2/stages/{stageId}/hint` with dialogue history and `userLevel`, increment `hintsUsedCount` only on success, and show `HintSuggestionCue` above the dock.

#### Scenario: Applying or retrying a conversational hint
- **WHEN** `HintSuggestionCue` renders a suggestion or network error
- **THEN** tapping `"استفاده از این جمله"` populates `messageText`, switches `inputMode` to `TEXT`, and dismisses the cue; on request failure, `hintsUsedCount` is unchanged and `"تلاش مجدد"` re-triggers the hint request

### Requirement: React Web Exit Guard, Rubric Evaluation, Grammar Review, and Guest Progress
Tapping back or `"پایان"` SHALL open `ChatExitConfirmDialog` with turn-aware options. Submitting evaluation SHALL invoke `POST /api/v2/stages/{stageId}/evaluate` when `objectiveCompleted == true` (applying rubric stars `3/2/1/0` and scores `100/85/70/50`), save `LocalGuestProgress` when `tier == GUEST` and passed, and display `FinishConversationDialog` with `EvaluationSummaryView` and `GrammarErrorsDetailView`.

#### Scenario: Auto-completing or manually finishing a conversation
- **WHEN** `objectiveCompleted` becomes true or `turnsCount >= stage.maxTurns` (and `!hasDismissedAutoFinishDialog`), or the user confirms finish in `ChatExitConfirmDialog`
- **THEN** the client submits evaluation, displays `FinishConversationDialog` with animated stars/score (`"رکورد!"` if `isHighScore`), clickable grammar-error count opening `GrammarErrorsDetailView`, `"ثبت نتیجه و ادامه مسیر"`, `"تلاش مجدد"`, and `"ادامه گفتگو"`

#### Scenario: Finishing before objective completion
- **WHEN** the user finishes with `turnsCount > 0` while `objectiveCompleted == false`
- **THEN** the client awards 0 stars and 0 score locally without marking the stage complete and offers `"ادامه گفتگو برای تکمیل هدف"`, `"تلاش از ابتدا"`, and `"خروج بدون ثبت"`

### Requirement: React Web First-Time 3-Step Chat Spotlight Guide
On first visit (`"chat"` guide uncompleted), once the stage loads, the web client SHALL elevate the bottom dock if needed and display a 3-step `AppGuideHost` spotlight tour covering `"chat_mic"` (`"صحبت با هوش مصنوعی"`), `"chat_objective"` (`"هدف این مرحله"`), and `"chat_hint"` (`"راهنمایی گرفتن"`), persisting completion on finish or dismiss.

#### Scenario: Completing the first-time chat guide tour
- **WHEN** a user opens `/chat/{stageId}` for the first time
- **THEN** `AppGuideHost` highlights the mic button, `"هدف مرحله"` chip, and lamp button sequentially and records `"chat"` as completed upon finishing or skipping
