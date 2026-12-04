# تسک‌های پیاده‌سازی: فاز ۱۱ وب — صفحه چت هوش مصنوعی، STT لحظه‌ای، TTS و دیکشنری داخل چت

## ۱. لایه Domain (`@aispeaking/domain`)

- [ ] ۱.۱ ایجاد فایل‌های `web/packages/domain/src/models/chat.ts` (`ChatMessage`، `ChatAiMessage`، `ChatUserMessage`، `ChatWaitingForAi`، `AiVoiceState`، `ChatStatus`، `StageChatTurnResult`، `StageChatStreamEvent`، `EvaluationSession`، `GrammarErrorDetail`، `HintSuggestion`)، `models/stt.ts` (`SttEngine`، `SttConnectionStatus`، `SttStreamEvent`، `SttTranscribeResult`) و `models/tts.ts` (`TtsVoice`، `SynthesizeAudioResult`) و اکسپورت از `index.ts`. بررسی پاس شدن `pnpm --dir web --filter @aispeaking/domain typecheck`.
- [ ] ۱.۲ گسترش `StageRepository` (یا افزودن `ChatRepository`)، افزودن `SttRepository` و `TtsRepository`، و ساخت UseCaseها (`SendStageChatMessageStreamUseCase`، `SendStageChatMessageUseCase`، `RequestStageHintUseCase`، `SubmitStageEvaluationUseCase`، `GetSttEngineUseCase`، `SaveSttEngineUseCase`، `SynthesizeTtsUseCase`، `GetTtsVoicesUseCase`). نوشتن تست‌های واحد برای روبریک امتیازدهی (`objectiveCompleted == false` -> ۰ ستاره و آستانه جریمه‌ها) و ذخیره موتور STT؛ تایید پاس شدن `pnpm --dir web --filter @aispeaking/domain test`.

## ۲. لایه API Client (`@aispeaking/api`)

- [ ] ۲.۱ افزودن `dto/chatDto.ts`، `mappers/chatMapper.ts`، `dto/sttDto.ts`، `dto/ttsDto.ts` و پیاده‌سازی `POST /api/v2/stages/{stageId}/chat/stream` (پارس تدریجی استریم SSE روی `ReadableStream` برای `chunk`، `text_done`، `done`، `error` و نادیده گرفتن `: keep-alive`)، `POST /api/v2/stages/{stageId}/chat`، `POST /api/v2/stages/{stageId}/hint` و `POST /api/v2/stages/{stageId}/evaluate` (همراه با ذخیره `LocalGuestProgress` در حالت مهمان). افزودن تست واحد برای تقطیع چانک‌های SSE، نگاشت `text_done`/`done` و لغو با `AbortSignal`؛ تایید پاس شدن تست‌های `@aispeaking/api`.
- [ ] ۲.۲ پیاده‌سازی `SttWebSocketClient` (`WS /api/v2/stt/live?token=<JWT>` با صف بافر ۶۰ چانکی پیش از اتصال، ارسال فریم باینری PCM16، دریافت JSONهای `ready`/`partial`/`final`/`error` و ارسال `{"type":"stop"}`)، `SttApi` (`POST /api/v2/stt/transcribe`)، `SttRepositoryImpl`، `TtsApi` (`GET /api/v2/tts/voices`، `POST /api/v2/tts/synthesize`، `GET /api/v2/tts/speak`، `GET /api/v2/tts/audio/{filename}`) و `TtsRepositoryImpl` و اکسپورت از `@aispeaking/api`. افزودن تست واحد برای بافر پیش از اتصال، خطای `server_busy` و ساخت URL توکن‌دار؛ تایید پاس شدن `typecheck` و تست‌ها.

## ۳. سیستم طراحی (`@aispeaking/ui`)

- [ ] ۳.۱ افزودن و اکسپورت آیکون‌های موردنیاز چت (`LampIcon`، `MicrophoneIcon`، `SendIcon`، `TranslateIcon`، `SpellCheckIcon`، `SettingsIcon`، `ExitIcon`، `PauseIcon`) و توکن‌های CSS شیشه‌ای اپل 2026 (`PrimaryAzure`، `PrimaryIndigo`، `SuccessCyan`، `GlassPanelRaised` تاریک/روشن، `BubbleAi`، `UserBubbleBrush`، حاشیه‌های اسپکولار) در `@aispeaking/ui` و در صورت اشتراک با لایتنر، قرار دادن کامپوننت نمایشی `DictionaryDetailSheet` در `@aispeaking/ui`. تایید پاس شدن `typecheck` و تست‌های `@aispeaking/ui`.

## ۴. موتورهای صوت و گفتار مرورگر و پکیج چت (`@aispeaking/feature-chat`)

- [ ] ۴.۱ راه‌اندازی پکیج `web/packages/features/chat` (`package.json`، `tsconfig.json`، `vitest.config.ts`، `src/testSetup.ts`، `src/index.ts`) با وابستگی صرف به `@aispeaking/domain` و `@aispeaking/ui` (صفر ایمپورت بین فیچرها). تایید `typecheck`.
- [ ] ۴.۲ پیاده‌سازی `WebAudioPlaybackEngine.ts` (باز کردن قفل `AudioContext` در تعامل کاربر برای iOS WebKit، `preload(url)`، پخش با `AudioBufferSourceNode` و جایگزین `HTMLAudioElement` با `playsinline`، ردیابی پخش تکی) و `WebSpeechRecorder.ts` (`getUserMedia`، نمونه‌کاهی نرم‌افزاری به PCM16 مونو ۱۶ کیلوهرتز از طریق `AudioWorkletNode` + جایگزین `ScriptProcessorNode`، تشخیص فعالیت صدا `RMS > 0.003` + تایمر سکوت ۵ ثانیه، موتور `SpeechRecognition` با شرط `!isIOS`، ارسال WAV به `/api/v2/stt/transcribe` در fallback، شنونده `offline` و مدیریت مجوز میکروفون سازگار با iOS). نوشتن تست‌های واحد برای تبدیل PCM16، توقف خودکار ۵ ثانیه و بایپس iOS؛ تایید پاس شدن تست‌ها.
- [ ] ۴.۳ پیاده‌سازی `ChatContract.ts` و `useChatController.ts` (چرخه MVI: لود مرحله و سطح کاربر بدون `401` در مهمان، پیام شروع AI، اتصال و بازاتصال وب‌سوکت STT و ترکیب `partial`/`final`، جابه‌جایی `VOICE`/`TEXT`، استریم SSE پاسخ، نمایش زودهنگام فوتر روی `text_done`، پخش خودکار صوت و ارزیابی خودکار ۲۵ ثانیه‌ای روی `done`، تلاش مجدد پیام ناموفق، تایید و دریافت راهنما بدون افزایش شمارنده در خطا، خروج/ارزیابی و ذخیره `LocalGuestProgress`، ریپلی مرحله، `WordTokenSelectorSheet` + `DictionaryDetailSheet` + لایتنر و تور راهنمای ۳ مرحله‌ای `"chat"`). نوشتن تست‌های جامع کنترلر هم‌ارز `ChatViewModelSttTest.kt`؛ تایید پاس شدن تست‌ها.
- [ ] ۴.۴ پیاده‌سازی کامپوننت‌ها و استایل‌های منطبق با Compose (`ChatScreen.tsx`، `ChatScreen.css`، `ChatToolbar.tsx`، `UserChatItem.tsx` با بج بیرون‌زده + SVG `CurvedDashLine` + `GrammarTipCard`، `AiChatItem.tsx` با `IridescentTypingDots` + تایپ تدریجی + ترجمه فارسی RTL + ۴ اکشن، `ChatBottomBar.tsx` با فوتر بدون داک و جمع/باز شدن نرم + `AppleRecordingPreparingButton` + شکل‌موج ۱۳ میله‌ای `AppleRecordingActiveWaveformButton` + هاله آبی پایین + `AppleConnectingButton` + `AppleDisconnectedButton` + `CompactConnectionWarningCapsule` + `CompactTranscriptCapsule` + `AppleCompactInputField`، `HintSuggestionCue.tsx`، `HintConfirmDialog.tsx`، `ObjectiveSheet.tsx`، `LanguageLevelSheet.tsx`، `ChatSettingsSheet.tsx`، `MicPermissionDialog.tsx`، `ChatExitConfirmDialog.tsx`، `FinishConversationDialog.tsx`، `WordTokenSelectorSheet.tsx` و `AppGuideHost`) با ایزوله‌سازی RTL/BiDi، پس‌زمینه محیطی تار دسکتاپ (`>= 768px`)، تم تاریک/روشن و `prefers-reduced-motion`. نوشتن تست کامپوننت‌ها و تایید پاس شدن تست‌ها.

## ۵. اتصال به اپلیکیشن کلاینت (`@aispeaking/client-app`)

- [ ] ۵.۱ رجیستر کردن مخازن و UseCaseهای چت، STT، TTS و دیکشنری در `web/apps/client-app/src/di/container.ts` و افزودن مسیر `/audio_cache` به پروکسی `web/apps/client-app/vite.config.ts`.
- [ ] ۵.۲ ایجاد `web/apps/client-app/src/routes/ChatRoute.tsx` با `React.lazy`، جایگزینی `ChatPlaceholderPage` در مسیر `/chat/:stageId` در `App.tsx` و پاکسازی `PlaceholderScreens.tsx`.

## ۶. یکپارچه‌سازی و تست مرورگر

- [ ] ۶.۱ اجرای `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` بدون هیچ خطا.
- [ ] ۶.۲ بررسی کامل `/app/chat/:stageId` با Chrome (Playwright) در ابعاد `1280x900` (دسکتاپ) و `390x844` (موبایل) در هر دو تم تاریک و روشن: ورود مهمان مرحله ۱ و کاربر لاگین‌شده (`09152413498` / `87799`) با صفر `console.error`/`pageerror` و صفر `401` ناخواسته، استریم پیام شروع AI، ارسال متنی و صوتی، بج گرامر و `GrammarTipCard`، اکشن‌های `AiChatItem` (پخش TTS، ترجمه، کپی، انتخابگر کلمه و افزودن به لایتنر)، `HintConfirmDialog` و `HintSuggestionCue`، شیت‌های هدف/سطح/تنظیمات/مجوز میکروفون، دیالوگ خروج و کارنامه `FinishConversationDialog` + `GrammarErrorsDetailView`، تور راهنمای ۳ مرحله‌ای و سلامت کامل چیدمان RTL/BiDi.

## گام‌های بعدی گردش کار (Workflow follow-up)

- بررسی اسناد تولیدشده (`proposal.md`، `specs/*/spec.md`، `design.md`، `tasks.md` و نسخه‌های فارسی `.fa.md`) و سپس شروع پیاده‌سازی با `openspec-apply-change`.
- آرشیو تغییر با `openspec-archive-change` پس از اتمام پیاده‌سازی و پاس شدن دروازه‌های اعتبارسنجی.
