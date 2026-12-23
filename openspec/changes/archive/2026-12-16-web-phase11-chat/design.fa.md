# طراحی فنی: فاز ۱۱ وب — صفحه چت هوش مصنوعی، تبدیل گفتار به متن لحظه‌ای، پخش صوت TTS و دیکشنری داخل چت

## زمینه (Context)
برای انگیزه و لیست تغییرات به [proposal.fa.md](./proposal.fa.md) مراجعه کنید.
در نسخه KMP Compose (`feature/chat/` و `sharedUI/`)، صفحه چت توسط `ChatViewModel` و `DefaultStageAudioController` هدایت می‌شود و پل‌های مرورگر برای پخش صوت، ضبط میکروفون و مجوزها در `webApp/.../WebAudioBridge.kt` و `webApp/.../index.html` پیاده‌سازی شده‌اند. در سمت سرور Ktor (`server/`)، تمامی اندپوینت‌های REST، استریم SSE، وب‌سوکت STT، سنتز TTS و دیکشنری هم‌اکنون فعال و مستند به OpenAPI 3.0.3 هستند. در وب React (`web/`)، صفحات `/home` و `/stages` هم‌اکنون به `/chat/:stageId` (که فعلاً `ChatPlaceholderPage` است) لینک می‌دهند و `DictionaryApi` و `LeitnerApi` در `@aispeaking/api` پیاده‌سازی شده‌اند.

## اهداف و غیرهدف‌ها (Goals / Non-Goals)

**اهداف:**
- رسیدن به تطابق کامل بصری، رفتاری و پروتکلی با `ChatScreen`، `ChatViewModel` و `WebAudioBridge` نسخه Compose در قالب پکیج ایزوله `@aispeaking/feature-chat` با معماری MVI (`ChatContract.ts` و `useChatController.ts`).
- پیاده‌سازی قابل اعتماد تبدیل گفتار به متن لحظه‌ای مرورگر (`WS /api/v2/stt/live` + ضبط PCM16 ۱۶ کیلوهرتز با Web Audio API + گزینه Web Speech API) و پخش صوت Kokoro TTS (`WebAudioPlaybackEngine` با باز کردن قفل صوتی iOS WebKit، پیش‌بارگذاری بافر و جایگزین `HTMLAudioElement`).
- پشتیبانی یکپارچه از موبایل (`< 768px`) و دسکتاپ (`>= 768px`) در چیدمان `dir="rtl"` (با ایزوله‌سازی `dir="ltr"` و `unicode-bidi: isolate` روی تمام متون انگلیسی حباب‌ها، فیلد ورودی، راهنما، تصحیح گرامر، چیپ‌های کلمه و فونتیک IPA) و در هر دو تم تاریک و روشن.
- رعایت `prefers-reduced-motion`، `100dvh` و `env(safe-area-inset-*)`، فونت حداقل `16px` برای فیلد ورودی جهت جلوگیری از زوم خودکار در iOS و نبود هیچ ایمپورت بین فیچرها.

**غیرهدف‌ها:**
- تغییر در منطق تجاری یا اسکیمای سرور Ktor (`stageRouting.kt`، `StageChatService.kt`، `progressRouting.kt`، `SttRouting.kt`، `TtsRouting.kt`، `DictionaryRouting.kt`).
- تغییر در کدهای KMP Compose (`feature/chat`) یا `webApp/`.
- افزودن کتابخانه‌های سنگین جانبی برای اسلایدر/انیمیشن (استفاده از Web Audio API بومی، انیمیشن‌های سبک `transform`/`opacity`، SVG برای `CurvedDashLine` و کامپوننت‌های `@aispeaking/ui`).

## تصمیمات فنی (Decisions)

### ۱. پکیج ایزوله (`@aispeaking/feature-chat`) و لایه‌بندی Clean Architecture
- **تصمیم**: مدل‌های خالص چت، STT و TTS، اینترفیس مخازن و UseCaseها در `@aispeaking/domain`؛ DTOها، مپرها، پارس‌کننده استریم SSE، `SttWebSocketClient`، `SttApi` و `TtsApi` در `@aispeaking/api`؛ آیکون‌های جدید و توکن‌های Liquid Glass در `@aispeaking/ui`؛ و تمام UI صفحه چت و آداپتورهای صوت و گفتار مرورگر در `web/packages/features/chat` قرار گرفته و از طریق `ChatRoute.tsx` با `React.lazy` لود شوند.
- **دلیل**: رعایت کامل قوانین جداسازی عمودی در `AGENTS.md` (عدم ایمپورت بین `@aispeaking/feature-*`) و سبک نگه داشتن باندل اولیه اپلیکیشن.
- **اشتراک‌گذاری `DictionaryDetailSheet`**: برای جلوگیری از تکرار کد بین `chat` و `leitner` بدون شکستن مرز فیچرها، `DictionaryDetailSheet` به‌صورت یک کامپوننت نمایشی خالص (Pure Presentational) در `@aispeaking/ui` قرار می‌گیرد (مشابه الگوی `SharedDictionaryDetailSheet` در Compose `sharedUI`).

### ۲. قراردادهای ارتباط با سرور (REST، SSE و WebSocket)
1. **مقداردهی اولیه مرحله و سطح کاربر**:
   - بررسی سطح دسترسی با `GetCurrentAccessTierUseCase`. فقط در صورت `tier !== 'GUEST'` درخواست `GET /api/v2/auth/me` ارسال می‌شود تا در حالت مهمان خطای `401` رخ ندهد (سطح پیش‌فرض مهمان `"A1"` است).
   - فراخوانی `GET /api/v2/stages/{stageId}`؛ در صورت خطای `401`/`402`/`403`/`404` یا شبکه، `StageLoadErrorState` با دکمه‌های «تلاش مجدد» و «بازگشت» نمایش داده می‌شود.
   - اگر `stage.initialSpeaker === 'Model'` باشد، بلافاصله استریم `POST /api/v2/stages/{stageId}/chat/stream` با `{ message: null, history: [], userLevel }` آغاز می‌شود.
2. **استریم مکالمه هوش مصنوعی (`POST /api/v2/stages/{stageId}/chat/stream`)**:
   - ارسال درخواست `fetch` با هدرهای `Accept: text/event-stream`، `Content-Type: application/json`، توکن اختیاری `Authorization: Bearer <token>` و `AbortController`.
   - خواندن تدریجی جریان با `response.body.getReader()` و `TextDecoder({ stream: true })` و تفکیک فریم‌ها با `\n\n` (با نرمال‌سازی `\r\n`):
     - خطوط خالی و کامنت‌های `: keep-alive` / `ping` / `keepalive` نادیده گرفته می‌شوند.
     - پارس JSON فیلد `data:` در قالب `{ type, delta, payload, message }`:
       - `chunk`: افزودن `delta` به متن حباب AI در حالی که `isModelSpeaking = true` است.
       - `text_done`: ثبت وضعیت گرامری پیام کاربر (`grammarFeedbackFa`، `correctedSentence`، `hasGrammarError`)، تکمیل متن، `translatedMessage` و `objectiveCompleted` در حباب AI و تنظیم فوری `isModelSpeaking = false` تا فوتر پایین پیش از پایان سنتز صوت بالا بیاید.
       - `done`: ثبت `audioUrl`، به‌روزرسانی `isObjectiveCompleted`، فراخوانی `preloadVoice(audioUrl)` و `playVoice(audioUrl)`. پس از اتمام پخش صوت (یا تایمر ایمنی ۲۵ ثانیه؛ یا ۹۰۰ میلی‌ثانیه در نبود صوت)، در صورت `!hasDismissedAutoFinishDialog && (isGoalCompleted || turnsCount >= maxTurns)` ارزیابی خودکار اجرا می‌شود.
       - `error` یا قطع غیرمنتظره قبل از `done`: وضعیت پیام کاربر به `Failed` تغییر می‌کند، حباب انتظار AI حذف و `turnsCount` کم می‌شود و چیپ «ارسال نشد؛ دوباره تلاش کن» نمایش داده می‌شود.
   - متد غیر-استریم `POST /api/v2/stages/{stageId}/chat` نیز جهت تطابق کامل مخزن در `StageApi` اضافه می‌شود.
3. **راهنما (Hint) و ارزیابی پایانی (Evaluate)**:
   - `POST /api/v2/stages/{stageId}/hint`: ارسال `{ messages: history, userLevel }` و افزایش `hintsUsedCount` **فقط** در صورت موفقیت پاسخ.
   - `POST /api/v2/stages/{stageId}/evaluate`: در صورت `objectiveCompleted === false`، بدون نیاز به ثبت در سرور یک `EvaluationSession` محلی با ۰ ستاره و ۰ امتیاز برمی‌گرداند. در صورت `objectiveCompleted === true`، با ارسال `{ objectiveCompleted, hintsUsedCount, turnsCount, grammarErrorsCount, grammarErrors, transcript }` به سرور، محاسبه روبریک (`penalties = hints + errors`: `0→3★/100`، `1→2★/85`، `2→1★/70`، `3+→0★/50`) انجام شده و برای کاربر مهمان (`tier === 'GUEST'`) در `LocalGuestProgress` ذخیره می‌شود (همراه با fallback محلی در صورت خطای شبکه).
4. **وب‌سوکت استریم گفتار به متن (`WS /api/v2/stt/live`)**:
   - ساخت نشانی `ws://` یا `wss://` و افزودن `?token=${encodeURIComponent(token)}` در صورت وجود JWT (زیرا مرورگر امکان ست کردن هدر `Authorization` در WebSocket ندارد).
   - بافر کردن تا ۶۰ چانک PCM16 در زمان `CONNECTING` و ارسال بلافاصله پس از برقراری ارتباط.
   - ارسال فریم‌های باینری PCM16 (۱۶ کیلوهرتز، مونو، علامت‌دار ۱۶ بیتی، little-endian) و ارسال فریم متنی `{"type":"stop"}` هنگام توقف.
   - پردازش فریم‌های JSON سرور (`ready`، `partial`، `final`، `error` شامل `server_busy`) و مدیریت قطع اتصال و آفلاین.
5. **سرویس صوت TTS و دیکشنری**:
   - پخش `audioUrl`های پاسخ چت (`/api/v1|v2/tts/audio/*.wav`) و تلفظ کلمات (`/audio_cache/words/*` یا `/api/v2/tts/speak?text=...`).
   - افزودن مسیر `/audio_cache` به `sharedProxy` در `web/apps/client-app/vite.config.ts` برای عملکرد بی‌نقص در محیط توسعه لوکال.

### ۳. ضبط صوت بلادرنگ مرورگر و سازگاری با iOS WebKit
- **تصمیم**: پیاده‌سازی `WebSpeechRecorder` با `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })`، ایجاد `AudioContext` با نرخ نمونه‌برداری سخت‌افزاری دستگاه (جهت جلوگیری از خطای `NotSupportedError` در iOS Safari) و نمونه‌کاهی نرم‌افزاری به ۱۶ کیلوهرتز مونو PCM16. استفاده از `AudioWorkletNode` (با ماژول Inline Blob) به‌عنوان اولویت اول و `ScriptProcessorNode(2048, 1, 1)` به‌عنوان جایگزین.
- **تشخیص فعالیت گفتار (VAD) و توقف خودکار ۵ ثانیه‌ای**: محاسبه `RMS` هر فریم (`rms > 0.003`) و ریست تایمر ۵۰۰۰ میلی‌ثانیه‌ای هنگام تشخیص صدا یا دریافت `partial`/`final` از سرور.
- **تدابیر اختصاصی iOS WebKit (منتقل‌شده از `index.html`)**:
  - شناسایی `isIOS`: در iOS همیشه `hasNativeRecognition() = false` برگردانده می‌شود (اجبار موتور `SttEngine.APP`) و به‌جای `navigator.permissions.query` (که در iOS خطا می‌دهد) از `localStorage('mic_perm_granted')` و فراخوانی همزمان `getUserMedia` داخل کلیک کاربر استفاده می‌شود.
  - آزادسازی همزمان `AudioContext` (`unlock` + بافر ۱ نمونه‌ای بی‌صدا) روی تعاملات کاربر و در `sendMessage` / `toggleRecording(true)` برای جلوگیری از بلاک شدن Autoplay پس از پاسخ استریم AI، همراه با جایگزین `HTMLAudioElement` (`playsinline`, `webkit-playsinline`).
- **جایگزین موتور مرورگر (غیر iOS)**: در صورت انتخاب `SttEngine.BROWSER`، استفاده از `SpeechRecognition` / `webkitSpeechRecognition` (`lang = 'en-US'`) و در صورت خطاهای `audio-capture`/`network`/`start_failed` تبدیل به ضبط PCM16 و ارسال فایل WAV به `POST /api/v2/stt/transcribe`.

### ۴. دیزاین 2026 Apple Liquid Glass و چیدمان واکنش‌گرا
- **پس‌زمینه و قاب صفحه**: ارتفاع `100dvh` بدون سرریز افقی با `AsyncStageBackground`. در موبایل (`< 768px`) نمایش تمام‌صفحه `stage.backgroundUrl` (`object-position: 36% 18%`)؛ در دسکتاپ (`>= 768px`) پس‌زمینه محیطی تار (`blur(28px)`) از همان تصویر پشت یک قاب شیشه‌ای متمرکز (`max-width: 820px`) تا نسبت تصویر عمودی کاراکتر حفظ شده و چهره بریده نشود.
- **حباب‌ها و بازخورد گرامری**:
  - `UserChatItem`: گرادیانت Azure-Indigo (`#0A84FF` -> `#5E5CE6`) با حاشیه اسپکولار، بج ۵۰٪ بیرون‌زده در پایین-راست، خط منحنی نقطه‌چین SVG (`CurvedDashLine` با ابعاد `24x32`) متصل به `GrammarTipCard` طلایی.
  - `AiChatItem`: آواتار `36px`، سطح شیشه‌ای `BubbleAi`، ۴ نقطه متحرک `IridescentTypingDots` (`#38BDF8`)، نمایش تدریجی کاراکترها در حین استریم، ترجمه فارسی کشویی و ردیف ۴ اکشن (`AiVoiceChip` با اکولایزر ۵ میله‌ای، `AiTranslateChip`، `AiDictionaryChip`، `AiCopyIconButton`).
- **فوتر شناور بدون داک (`ChatBottomBar`)**:
  - حذف کادر خارجی؛ دکمه‌های شیشه‌ای مستقل (`48px` کناری و `68px` میکروفون). عرض متمرکز `280px` در حالت آماده و باز شدن نرم (`650ms`) به لبه‌ها در حالت ضبط فعال یا `TEXT`.
  - شکل‌موج ۱۳ میله‌ای `AppleRecordingActiveWaveformButton` همراه با هاله آبی متحرک پایین؛ احترام کامل به `prefers-reduced-motion`؛ و اندازه فونت `16px` در `AppleCompactInputField` برای جلوگیری از زوم خودکار در موبایل iOS.

### ۵. اسکرول خودکار هوشمند و کیبورد مجازی
- **تصمیم**: پایش موقعیت اسکرول (`scrollHeight - scrollTop - clientHeight <= 24`) برای تشخیص `isAtBottom` و مدیریت `userScrolledAwayThisTurn`. در هر نوبت جدید کاربر یا بازگشت به انتها ریست می‌شود و در رخدادهای پیام جدید، باز شدن باکس گرامر، چانک‌های استریم (با throttle ۱۲۰ms)، اتمام پاسخ AI، تغییر به `TEXT` و تغییر اندازه `visualViewport` (باز شدن کیبورد) به‌نرمی به انتها اسکرول می‌کند.

## ریسک‌ها و راه‌حل‌ها (Risks / Trade-offs)
- **تفاوت پشتیبانی `AudioWorklet` و `ScriptProcessorNode` در مرورگرها** ← راه‌حل: استفاده از `AudioWorkletNode` با Blob URL و بازگشت خودکار به `ScriptProcessorNode(2048, 1, 1)` در مرورگرهای قدیمی‌تر.
- **بلاک شدن Autoplay در iOS پس از تاخیر استریم و سنتز صوت** ← راه‌حل: آزادسازی همزمان `AudioContext` هنگام لمس دکمه ارسال/ضبط و بازگشت ایمن وضعیت دکمه `پخش` در صورت رد شدن `play()` تا کاربر با یک لمس بشنود.
- **بافرینگ پروکسی روی استریم SSE** ← راه‌حل: خواندن مستقیم `ReadableStream` و پشتیبانی از خطوط `: keep-alive` سرور.
- **دسترسی به صوت دیکشنری در توسعه لوکال** ← راه‌حل: افزودن پروکسی `/audio_cache` در `vite.config.ts`.
