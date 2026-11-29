# طراحی فنی: چت و مکالمه هوش مصنوعی (AI Stage Chat & Evaluation)

## کلاینت (`feature/chat`)
- `ChatViewModel` وضعیت کامل چت را در `ChatUiState` نگه می‌دارد: لیست پیام‌ها (`chats`)، حالت ورودی (`ChatInputMode.VOICE` یا متنی)، وضعیت ضبط و استریم (`isModelSpeaking`, `currentlyPlayingUid`)، تعداد نوبت‌ها (`turnsCount`)، تعداد راهنماهای مصرف‌شده (`hintsUsedCount`)، و وضعیت شیت‌ها و دیالوگ‌ها (`ObjectiveSheet`, `ChatSettingsSheet`, `LanguageLevelSheet`, `HintConfirmDialog`, `FinishConversationDialog`, `ChatExitConfirmDialog`).

## سرور (`stageRouting` و `progressRouting`)
- **استریم SSE**: اندپوینت `/api/v2/stages/{stageId}/chat/stream` هدرهای `NoCache`، `keep-alive` و `X-Accel-Buffering: no` را تنظیم کرده و رویدادهای `StageChatStreamServerEvent` را با نوع‌های `chunk`، `text_done`، `done` و `error` ارسال می‌کند.
- **ارزیابی روبریک (`EvaluationRubricService`)**:
  - `totalPenalties = grammarErrorsCount + hintsUsedCount`
  - اگر `!objectiveCompleted`: `stars = 0`, `score = 0`
  - در غیر این صورت: `0 -> (3 stars, 100)`، `1 -> (2 stars, 85)`، `2 -> (1 star, 70)`، `3+ -> (0 stars, 50)`.
  - پیشرفت کاربران احراز هویت‌شده در `StageProgressRepo.saveOrUpdateProgress` ذخیره می‌شود.
