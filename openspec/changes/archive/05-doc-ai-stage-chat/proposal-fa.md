# پروپوزال: مستندسازی چت و مکالمه هوش مصنوعی (AI Stage Chat & Evaluation)

## چرا (Why)

مکالمه تعاملی با کاراکتر هوش مصنوعی در هر مرحله (به صورت متنی و صوتی همراه با استریم SSE)، مدیریت اهداف ماموریت، راهنمای هوشمند (Hint)، بازخورد گرامری و ارزیابی نهایی با سیستم ستاره‌دهی پیاده‌سازی شده است و باید در OpenSpec مستند شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **مکالمه استریم و غیرستریم (`POST /api/v2/stages/{stageId}/chat` و `/chat/stream`)**: ارسال پیام و تاریخچه مکالمه، استریم رویدادهای SSE (`chunk`، `text_done`، `done`، `error`) همراه با ترجمه فارسی، تشخیص خطای گرامری (`hasGrammarError`، `correctedSentence`، `grammarFeedbackFa`)، وضعیت تکمیل هدف (`objectiveCompleted`) و لینک صوت (`audioUrl`).
- **اهداف، تنظیمات و راهنما (`ObjectiveSheet`, `ChatSettingsSheet`, `LanguageLevelSheet`, `POST /api/v2/stages/{stageId}/hint`)**: مشاهده اهداف مرحله، تنظیم سطح زبان پاسخ و حالت ورودی صوتی/متنی، و درخواست پیشنهاد جمله انگلیسی به همراه توضیح فارسی (`HintConfirmDialog` و `HintSuggestionCue`).
- **ارزیابی و ثبت پیشرفت (`POST /api/v2/stages/{stageId}/evaluate` و `EvaluationRubricService`)**: محاسبه جریمه (`totalPenalties = grammarErrorsCount + hintsUsedCount`)، اختصاص ۰ تا ۳ ستاره و نمره (۱۰۰/۸۵/۷۰/۵۰/۰) در صورت تکمیل هدف، ذخیره رکورد برتر در `StageProgressRepo` و باز کردن مرحله بعدی در صورت کسب حداقل ۱ ستاره.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `ai-stage-chat`: مکالمه متنی و صوتی با AI بر پایه سناریوی مرحله، استریم SSE، بازخورد گرامری، درخواست راهنما، مدیریت اهداف و ارزیابی پایانی مرحله.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/chat/` (`ChatViewModel`, `ChatScreen`, `ChatToolbar`, `ChatBottomBar`, `AiChatItem`, `UserChatItem`, `ObjectiveSheet`, `ChatSettingsSheet`, `LanguageLevelSheet`, `HintConfirmDialog`, `HintSuggestionCue`, `FinishConversationDialog`, `ChatExitConfirmDialog`)
- **سرور**: `server/.../feature/stage/` (`stageRouting.kt`, `StageChatService.kt`), `server/.../feature/stage_progress/` (`progressRouting.kt`, `EvaluationRubricService.kt`, `StageProgressRepo.kt`)
