# پروپوزال: فاز ۱۱ وب — صفحه چت هوش مصنوعی، تبدیل گفتار به متن لحظه‌ای، پخش صوت TTS و دیکشنری داخل چت (`07-ai-stage-chat`، `08-speech-to-text`، `09-text-to-speech`، `13-dictionary`)

## چرا؟ (Why)
در حال حاضر در کلاینت وب React (`web/apps/client-app`)، مسیر `/chat/:stageId` فقط یک صفحه موقت (`ChatPlaceholderPage`) نمایش می‌دهد؛ در حالی که صفحات `Home` (`/home`) و `StageList` (`/stages`) کاربر را برای شروع یا تکرار مکالمه به `/chat/{stageId}` هدایت می‌کنند. از سوی دیگر، نسخه KMP Compose (`feature/chat/`، `sharedUI/`، `webApp/.../WebAudioBridge.kt` و `webApp/.../index.html`) تجربه کامل مکالمه با طراحی **2026 Apple Liquid Glass** را پیاده‌سازی کرده است — شامل استریم لحظه‌ای پاسخ AI روی SSE، تصحیح و بازخورد گرامری، تبدیل گفتار به متن بلادرنگ روی WebSocket (`WS /api/v2/stt/live`)، پیش‌بارگذاری و پخش صوت Kokoro TTS با باز کردن قفل صوتی iOS WebKit، راهنمای هوشمند حین مکالمه، شیت‌های هدف/سطح/تنظیمات، انتخابگر واژه و دیکشنری با ذخیره در لایتنر، و کارنامه ارزیابی نهایی — و تمامی اندپوینت‌های متناظر در سرور Ktor آماده هستند.

## چه چیزهایی تغییر می‌کند؟ (What Changes)
- **بک‌اند (`server/`)**: نیاز به تغییر شکسته‌کننده یا بازنویسی API نیست. اندپوینت‌های موجود (`GET /api/v2/stages/{stageId}`، `POST /api/v2/stages/{stageId}/chat/stream`، `POST /api/v2/stages/{stageId}/chat`، `POST /api/v2/stages/{stageId}/hint`، `POST /api/v2/stages/{stageId}/evaluate`، `WS /api/v2/stt/live`، `POST /api/v2/stt/transcribe`، `GET /api/v2/tts/*`، `POST /api/v2/dictionary/lookup`، `POST /api/v2/leitner/cards`، `/audio_cache/words/{filename}`) هم‌اکنون کاربران احراز هویت‌شده و مهمان (در چارچوب `enforceStageAccess`) را پشتیبانی می‌کنند. تنها در تنظیمات پروکسی توسعه Vite (`web/apps/client-app/vite.config.ts`) مسیر `/audio_cache` نیز در کنار `/api` (`ws: true`)، `/uploads` و `/resources` اضافه می‌شود.
- **لایه Domain (`@aispeaking/domain`)**:
  - افزودن `models/chat.ts` (`ChatMessage`، `ChatUserMessage`، `ChatAiMessage`، `ChatWaitingForAi`، `AiVoiceState`، `ChatStatus`، `StageChatTurnResult`، `StageChatStreamEvent`، `EvaluationSession`، `GrammarErrorDetail`، `HintSuggestion`).
  - افزودن `models/stt.ts` (`SttEngine`، `SttConnectionStatus`، `SttStreamEvent`، `SttTranscribeResult`) و `models/tts.ts` (`TtsVoice`، `SynthesizeAudioResult`).
  - افزودن مخازن و UseCaseهای چت، STT و TTS (`SendStageChatMessageStreamUseCase`، `SendStageChatMessageUseCase`، `RequestStageHintUseCase`، `SubmitStageEvaluationUseCase`، `GetSttEngineUseCase`، `SaveSttEngineUseCase`، `SynthesizeTtsUseCase`).
- **لایه API Client (`@aispeaking/api`)**:
  - افزودن `dto/chatDto.ts`، `mappers/chatMapper.ts`، کلاینت استریم SSE برای `POST /api/v2/stages/{stageId}/chat/stream` (پارس رویدادهای `chunk`، `text_done`، `done`، `error` و خطوط `: keep-alive`) و متدهای REST برای `/chat`، `/hint` و `/evaluate`.
  - افزودن `SttWebSocketClient` (`WS /api/v2/stt/live?token=<JWT>` با صف بافر ۶۰ چانکی پیش از اتصال، ارسال فریم باینری PCM16، دریافت JSONهای `ready`/`partial`/`final`/`error` و ارسال فریم متنی `{"type":"stop"}` در پایان)، `SttApi` (`POST /api/v2/stt/transcribe`)، `SttRepositoryImpl` (ذخیره موتور انتخاب‌شده در `BrowserStorageAdapter`) و `TtsApi` / `TtsRepositoryImpl`.
  - استفاده مجدد از `DictionaryApi` و `LeitnerApi` موجود.
- **سیستم طراحی (`@aispeaking/ui`)**:
  - افزودن آیکون‌های موردنیاز صفحه چت (`LampIcon`، `MicrophoneIcon`، `SendIcon`، `TranslateIcon`، `SpellCheckIcon`، `SettingsIcon`، `ExitIcon`، `PauseIcon`) و توکن‌های شیشه‌ای اپل (`PrimaryAzure`، `PrimaryIndigo`، `SuccessCyan`، `Gold`، `Coral`، حاشیه‌های اسپکولار تاریک و روشن) و در صورت اشتراک‌گذاری با لایتنر، کامپوننت `DictionaryDetailSheet`.
- **پکیج فیچر (`@aispeaking/feature-chat`)**:
  - ایجاد پکیج ایزوله عمودی (`web/packages/features/chat`) با الگوی MVI (`ChatContract.ts`، `useChatController.ts`) و آداپتورهای صوت و گفتار مرورگر (`WebAudioPlaybackEngine.ts`، `WebSpeechRecorder.ts`) کاملاً منطبق با UI/UX نسخه Compose:
    1. پس‌زمینه صحنه تمام‌صفحه (`AsyncStageBackground` با تصویر `backgroundUrl` + گرادیانت ویگنت تم تاریک/روشن؛ در دسکتاپ `>= 768px` همراه با لایه پس‌زمینه تار محیطی و ستون متعادل مکالمه بدون کشیدگی تصویر یا اسکرول افقی).
    2. هدر شیشه‌ای شناور `ChatToolbar` (چیپ «هدف مرحله»، کپسول عنوان مرحله و «سطح {userLevel}»، دکمه طلایی «پایان» / «در حال بررسی»، و نوار پیشرفت اختیاری).
    3. لیست مکالمه LTR انگلیسی (`AiChatItem` با ۴ نقطه رقصان `IridescentTypingDots`، انیمیشن تایپ تدریجی، ترجمه فارسی کشویی RTL، ردیف ۴ اکشن `پخش`/`توقف` + اکولایزر، `ترجمه`، `دیکشنری`، `کپی` + توست بالا؛ `UserChatItem` با حباب گرادیانت Azure-Indigo، بج ۵۰٪ بیرون‌زده وضعیت گرامر، خط منحنی نقطه‌چین `CurvedDashLine` + کارت طلایی `GrammarTipCard` و چیپ تلاش مجدد؛ و کارت `YourTurnState` با متن «نوبت توئه!»).
    4. فوتر شناور بدون داک `ChatBottomBar` (در زمان پاسخ‌گویی AI مخفی می‌شود مگر در زمان تور راهنما)، چینش سه‌دکمه‌ای متمرکز در حالت آماده و باز شدن نرم به گوشه‌ها در حین ضبط فعال یا حالت تایپ متنی، دکمه شکل‌موج ۱۳ میله‌ای `AppleRecordingActiveWaveformButton` به همراه هاله آبی متحرک پایین صفحه، کپسول «در حال آماده‌سازی…»، حلقه چرخان اتصال، دکمه و کپسول هشدار قطع ارتباط، کپسول «رونویسی همزمان صدا» («ویرایش متن»، «پاک کردن» و نشانگر فیروزه‌ای چشمک‌زن)، و فیلد متنی `AppleCompactInputField` («Type in English…» با ارسال توسط Enter).
    5. تمامی شیت‌ها و مودال‌های Compose: `ObjectiveSheet`، `LanguageLevelSheet`، `ChatSettingsSheet` (تغییر بین موتور اپلیکیشن WebSocket و موتور بومی مرورگر)، `MicPermissionDialog` (شامل مدیریت خاص iOS Safari/Chrome)، `HintConfirmDialog` و `HintSuggestionCue`، `ChatExitConfirmDialog`، `FinishConversationDialog` (نمای خلاصه کارنامه + نمای جزئیات خطاهای گرامری)، `WordTokenSelectorSheet`، `DictionaryDetailSheet` و تور راهنمای ۳ مرحله‌ای `AppGuideHost` (`chat_mic`، `chat_objective`، `chat_hint`).
- **اپلیکیشن کلاینت (`@aispeaking/client-app`)**:
  - تزریق وابستگی‌های چت، STT، TTS و دیکشنری در `src/di/container.ts`، ایجاد `ChatRoute.tsx` با Lazy Loading در `src/App.tsx` و حذف `ChatPlaceholderPage`.

## قابلیت‌ها (Capabilities)
### قابلیت‌های جدید
- ندارد (پیاده‌سازی کامل اسپک‌های موجود چت، STT، TTS و دیکشنری در وب React با تطابق کامل با Compose).

### قابلیت‌های تغییریافته
- `07-ai-stage-chat`: مستندسازی دقیق طراحی 2026 Apple Liquid Glass صفحه چت، چرخه MVI و اسکرول خودکار هوشمند، پروتکل استریم SSE و نوبتی، پیام شروع AI، راهنما (Hint)، شیت‌های هدف/سطح/خروج/ارزیابی، ذخیره محلی پیشرفت مهمان و تور راهنمای ۳ مرحله‌ای.
- `08-speech-to-text`: مستندسازی فوتر صوتی شناور، نمونه‌برداری Web Audio API و تبدیل به PCM16 مونو ۱۶ کیلوهرتز، کلاینت استریم `WS /api/v2/stt/live` با بافر ۶۰ چانکی پیش از اتصال، تشخیص سکوت ۵ ثانیه‌ای (VAD)، موتور Web Speech API مرورگر (با بایپس اجباری در iOS WebKit)، شیت `ChatSettingsSheet`، دیالوگ `MicPermissionDialog`، قطع اینترنت و تبدیل دسته‌ای HTTP.
- `09-text-to-speech`: مستندسازی باز کردن قفل AudioContext در تعامل لمسی iOS WebKit، پیش‌بارگذاری بافر صوتی، پخش با `AudioBufferSourceNode` و جایگزین `HTMLAudioElement`، ردیابی پخش تکی (`currentlyPlayingUid`)، پخش خودکار پس از `done`، ارزیابی خودکار پس از اتمام پخش صوت و اندپوینت‌های TTS.
- `13-dictionary`: مستندسازی انتخابگر واژه و عبارت `WordTokenSelectorSheet` از روی حباب‌های AI با انتخاب پیوسته چندکلمه‌ای، اتصال `DictionaryDetailSheet`، پخش تلفظ Kokoro در شیت دیکشنری و افزودن تک‌ضرب به جعبه لایتنر.

## تاثیر (Impact)
- **پکیج جدید وب**: `web/packages/features/chat` (`@aispeaking/feature-chat`).
- **پکیج‌های به‌روزرسانی‌شده وب**: `web/packages/domain`، `web/packages/api-client`، `web/packages/design-system`، `web/apps/client-app` (`vite.config.ts`، `container.ts`، `App.tsx`، `ChatRoute.tsx`).
- **بدون تغییر در**: منطق تجاری `server/` و کدهای Compose (`feature/chat`).
