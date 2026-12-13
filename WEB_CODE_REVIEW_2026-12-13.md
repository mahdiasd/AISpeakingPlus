# بررسی کد React — اپ وب (`web/`) و پنل ادمین (`admin-web/`)

تاریخ: ۱۳ دسامبر ۲۰۲۶ — فقط بررسی؛ هیچ کدی تغییر داده نشده است.

## روش و محدودیت‌ها

- **ایندکس codebase-memory**: وضعیت `ready` است (آخرین ایندکس کامل `2026-12-12T19:12Z`، watcher فعال) و `check_index_coverage` برای فایل‌های chat مشکلی گزارش نکرد. چون درخت کاری تغییرات commit‌نشده دارد (`ChatScreen.tsx`، `AiChatItem.tsx`، `TextShimmer.tsx`، `design-system/package.json`، …) **همه‌ی یافته‌ها از خواندن مستقیم فایل‌های working tree استخراج شده‌اند**، نه از گراف.
- **برچسب‌ها**: «قطعی» = مکانیزم در کد کاملاً دیده شد؛ «محتمل» = منطقی است ولی نیاز به تست دستی/سرور دارد.
- تست‌های chat اجرا شد: ۴۸ تست پاس. هیچ تستی برای `retrySendMessage` یا رفتار `onended` هنگام `stop()` وجود ندارد (mock موتور پخش اصلاً `onended` را شبیه‌سازی نمی‌کند). `pnpm build` اپ کلاینت موفق بود.
- **عمیق بررسی نشد**: `useLeitnerController` (فقط الگوهای async)، `DictionaryDetailSheet`، `StageEditorPage`، `PromoCodesPage`، `AnnouncementsPage`، `AppVersionConfigPage`، `ProfileScreen`، `PlacementTest`، `Leaderboard`، تصاویر/آیکون‌ها.

---

# بخش ۱ — Chat (عمیق‌ترین بررسی)

## 🔴 بحرانی / باگ عملکردی

### C1. «تلاش مجدد» پیام ناموفق عملاً ارسال نمی‌کند — قطعی
[useChatController.ts:769-779](web/packages/features/chat/src/useChatController.ts:769)
`retrySendMessage` ابتدا با `update()` پیام را حذف و `messageText` را پر می‌کند و بلافاصله `sendMessage()` را صدا می‌زند. اما `sendMessage` از `stateRef.current.messageText` می‌خواند که فقط در **رندر** بعدی به‌روز می‌شود (خط ۱۰۰-۱۰۱) → هنوز `''` است → `return` می‌کند.
**نتیجه**: حباب ناموفق ناپدید می‌شود و متن فقط به کادر ورودی برمی‌گردد؛ اگر کاربر قبلاً متن دیگری در کادر داشته، همان ارسال می‌شود و پیام ناموفق گم می‌شود.
**راه‌حل**: `sendMessage(contentOverride?)` یا یک `sendContent(content)` داخلی که مستقیم متن را بگیرد.

### C2. `onended` هنگام `stop()` هم صدا زده می‌شود → ارزیابی خودکار در زمان نامناسب — قطعی (مکانیزم) / محتمل (سناریو)
[WebAudioPlaybackEngine.ts:200-206](web/packages/features/chat/src/audio/WebAudioPlaybackEngine.ts:200)
`source.onended` بیرون از شرط `playbackId` فراخوانی `onEnded` می‌کند و طبق spec وب‌اودیو `stop()` هم `ended` را شلیک می‌کند. در نتیجه:
- وقتی پیام آخر AI (که هدف را کامل کرده) پخش می‌شود و کاربر مایک را می‌زند (`pauseAllAudio → playback().stop()`)، callback `finish` اجرا می‌شود و `shouldAutoComplete` (که در closure ثابت مانده، [useChatController.ts:677-698](web/packages/features/chat/src/useChatController.ts:677)) تایمر ۵۰۰ms را می‌گذارد → **دیالوگ ارزیابی وسط ضبط صدا باز می‌شود**.
- `submitEvaluation` خودش `playback().stop()` می‌زند (خط ۷۸۶) → `finish` تایمر دوباره می‌گذارد → احتمال `POST /evaluate` دوم.
- توقف و پخش سریع همان پیام: callback قدیمی وضعیت را `Stopped` می‌کند در حالی که صدا در حال پخش است.
مسیر fallback (`HTMLAudioElement`) برعکس عمل می‌کند (روی `stop()` callback نمی‌دهد) → رفتار ناسازگار.
**راه‌حل**: `onEnded` فقط وقتی `playbackId === this.playbackId`؛ و در `finish` وضعیت لحظه‌ای (`hasDismissed…`, `isRecording`, `isSubmitting…`) را دوباره بررسی کن.

### C3. پخش خودکار صدای AI روی ضبط کاربر — قطعی
[useChatController.ts:654-706](web/packages/features/chat/src/useChatController.ts:654)
`text_done` مقدار `isModelSpeaking=false` می‌کند، پس کاربر می‌تواند قبل از رسیدن `done` ضبط را شروع کند؛ وقتی `done` برسد صدا بدون بررسی `isRecording` پخش می‌شود (میکروفون همان را می‌گیرد/اکو). همچنین تایمر ایمنی ۲۵ثانیه‌ای ارزیابی ([:696-699](web/packages/features/chat/src/useChatController.ts:696)) ممکن است وسط ضبط یا تایپ کاربر ارزیابی را بفرستد.

### C4. دکمه «پایان» حین استریم فعال است — قطعی
[ChatToolbar.tsx:71](web/packages/features/chat/src/components/ChatToolbar.tsx:71) فقط `isFinishing || stage === null` را چک می‌کند و `submitEvaluation` ([:785](web/packages/features/chat/src/useChatController.ts:785)) استریم را abort نمی‌کند و `isModelSpeaking` را بررسی نمی‌کند. ترنسکریپتِ ارسالی ناقص است و `done` دیرهنگام روی دیالوگ ارزیابی صدا پخش می‌کند.

### C5. نتیجه‌ی ارزیابی «محلی» به کاربر می‌گوید ثبت شده، در حالی که سرور نه — قطعی (رفتار) / محتمل (اثر)
[chatUseCases.ts:137-156](web/packages/domain/src/usecases/chatUseCases.ts:137)
اگر `POST /evaluate` شکست بخورد، use-case موفقیتِ محلی با پیام «پیشرفتت با موفقیت ثبت شد!» و `unlockedNextStage=true` برمی‌گرداند؛ هیچ صف retry یا اطلاع‌رسانی نیست. به‌علاوه `HttpClient` تایم‌اوت ۱۵ثانیه برای همه‌ی درخواست‌هاست ([httpClient.ts:31](web/packages/api-client/src/http/httpClient.ts:31)) در حالی که evaluate/hint/TTS LLM-محورند → احتمال بالای fallback کاذب. و سرور هرگز نتیجه را ندیده.
**نیاز به تأیید**: خود spec ([07-ai-stage-chat/spec.md](openspec/specs/07-ai-stage-chat/spec.md)) می‌گوید ستاره‌ها را سرور می‌دهد؛ fallback محلی با آن همخوان نیست.

### C6. SSE: بدون timeout، بدون مدیریت ۴۰۱ — قطعی
[chatApi.ts:65-114](web/packages/api-client/src/api/chatApi.ts:65)
- هیچ idle-timeout/watchdog نیست؛ اگر سرور وسط استریم ساکت شود `isModelSpeaking` تا ابد `true` می‌ماند، dock پنهان می‌شود و کاربر قفل است (فقط رویداد `offline` مرورگر کمک می‌کند).
- `fetch` خام است و `onUnauthorized` را صدا نمی‌زند؛ با توکن منقضی هر ارسال «خطا (401)» می‌گیرد و retry (حتی اگر C1 درست شود) تا ابد شکست می‌خورد.
- پیام خطای رویداد `error` در `runChatTurn` کاملاً دور ریخته می‌شود؛ کاربر فقط چیپ عمومی «ارسال نشد» را می‌بیند (402/۴۲۹/محدودیت اشتراک قابل تشخیص نیست).

## 🟠 مهم

### C7. پیام‌های ناموفق وارد history می‌شوند — قطعی
[chatUseCases.ts:51-61](web/packages/domain/src/usecases/chatUseCases.ts:51) و [useChatController.ts:611-613](web/packages/features/chat/src/useChatController.ts:611): `buildChatHistory` وضعیت `failed`/`sending` را فیلتر نمی‌کند → پیام ناموفق قبلی به‌همراه پیام جدید به مدل می‌رسد (دو نقش `User` پشت‌سرهم)، و در `requestHint`/`submitEvaluation` هم وارد transcript می‌شود.

### C8. `clearMessageText` ناقص + اکشن مرده → متن پاک‌شده برمی‌گردد — قطعی
[ChatBottomBar.tsx:134-137](web/packages/features/chat/src/components/ChatBottomBar.tsx:134) به‌جای `actions.clearMessageText` ([:1046](web/packages/features/chat/src/useChatController.ts:1046) — بی‌استفاده) ترکیب `onVoiceToggle(false)+onTextChange('')` را صدا می‌زند. `finalizedTranscriptRef` پاک نمی‌شود و `acceptFinalTranscriptRef` همچنان `true` است؛ رویداد `final` دیرهنگام Whistle متن قبلی را دوباره می‌نویسد. (همین `final` دیرهنگام می‌تواند ویرایش دستی کاربر را هم بازنویسی کند.)

### C9. پیام «فقط انگلیسی بنویس» در حالت TEXT هرگز دیده نمی‌شود — قطعی
[useChatController.ts:1028-1036](web/packages/features/chat/src/useChatController.ts:1028) خطا را در `sttError` می‌گذارد، ولی بنر در [ChatBottomBar.tsx:59-63](web/packages/features/chat/src/components/ChatBottomBar.tsx:59) فقط در `inputMode === 'VOICE'` نمایش داده می‌شود. کاربر در TEXT حروف فارسی را بی‌صدا از دست می‌دهد؛ بعداً با رفتن به VOICE بنر قرمز کهنه همراه با دکمه «تلاش مجدد STT» ظاهر می‌شود. همین مشکل برای پیام «اتصال اینترنت قطع شد» (دکمه‌ی retry اشتباه).

### C10. Textarea هنگام پاسخ AI `disabled` می‌شود → کیبورد موبایل بسته می‌شود — قطعی
[ChatBottomBar.tsx:508-516](web/packages/features/chat/src/components/ChatBottomBar.tsx:508) (`disabled` + `readOnly`) و هیچ `autoFocus`/`focus()` بعد از سوییچ به TEXT یا بعد از جواب AI نیست. هر نوبت: کیبورد می‌بندد و باید دوباره لمس شود. (`readOnly` کافی است + بازگرداندن focus.)

### C11. لود صحنه یک آبشار ۳مرحله‌ای است — قطعی
[useChatController.ts:416-464](web/packages/features/chat/src/useChatController.ts:416): `getCurrentAccessTier` (برای کاربر لاگین‌شده یک درخواست `subscription status`) ← `getUserProfile` ← `getStageDetail` ← تازه SSE سلام. پروفایل و جزئیات مرحله مستقل‌اند (`Promise.all` بعد از tier). همچنین tier هر بار از شبکه گرفته می‌شود ([subscriptionUseCases.ts:20-37](web/packages/domain/src/usecases/subscriptionUseCases.ts:20)) و Home همان endpoint را دوباره صدا می‌زند ([useHomeController.ts:157-164](web/packages/features/home/src/useHomeController.ts:157)). هیچ لایه‌ی cache/dedupe (TanStack/SWR) در پروژه نیست، در حالی که AGENTS.md الزام کرده.

### C12. دو درخواست هم‌زمان برای یک فایل صوتی (preload + play) — قطعی
[useChatController.ts:683-695](web/packages/features/chat/src/useChatController.ts:683) ابتدا `engine.preload(url)` و بلافاصله `engine.play(url)` را صدا می‌زند؛ `play` از `cache` می‌خواند که هنوز پر نشده → `fetchAndDecode` دوباره (دانلود و decode دوبار). موتور in-flight dedupe ندارد.

### C13. fallback پخش آدرس اشتباه می‌دهد و خطا را قورت می‌دهد — قطعی
- [WebAudioPlaybackEngine.ts:211](web/packages/features/chat/src/audio/WebAudioPlaybackEngine.ts:211): `playFallback(this.resolveUrl(''), …)` ← صفحه‌ی ریشه (`origin + '/'`) را به‌عنوان صوت لود می‌کند.
- [:231-258](web/packages/features/chat/src/audio/WebAudioPlaybackEngine.ts:231): `audio.onerror` و رد شدن `play()` هیچ‌گاه `onEnded` نمی‌زنند → `voiceState` برای همیشه `Playing` می‌ماند.
- `attachGestureUnlock` هرگز فراخوانی نمی‌شود (کد مرده).

### C14. همپوشانی لودها / StrictMode — قطعی (dev) / محتمل (prod با Retry)
[useChatController.ts:468-497](web/packages/features/chat/src/useChatController.ts:468) cleanup مقدار `stageLoadedRef=false` می‌کند و اجرای دوم، `loadStage` را دوباره صدا می‌زند؛ `loadStage` توکن نسل ندارد و استریم قبلی را abort نمی‌کند (`requestInitialAiGreeting` [:339](web/packages/features/chat/src/useChatController.ts:339)) → دو سلام هم‌زمان با `aiUid` متفاوت. همین با چند ضربه روی «تلاش مجدد» در prod هم رخ می‌دهد. `replayStage` ([:1114](web/packages/features/chat/src/useChatController.ts:1114)) هم صدا/استریم/`isModelSpeaking`/`currentlyPlayingUid` را ریست نمی‌کند. همچنین در StrictMode `dispose()` موتور پخش اجرا می‌شود ولی ref همان نمونه‌ی disposed را نگه می‌دارد.

### C15. Auto-scroll ممکن است انتهای متن را جا بیندازد، و با ارسال پیام دوباره پایین نمی‌رود — قطعی
[ChatScreen.tsx:65-87](web/packages/features/chat/src/ChatScreen.tsx:65): throttle ۹۰ms فقط لبه‌ی اول دارد (بدون trailing)؛ آخرین chunk/تایپ‌رایتر/کارت گرامر زیر fold می‌ماند. `userScrolledAwayRef` هنگام ارسال پیام جدید ریست نمی‌شود، پس اگر کاربر بالا اسکرول کرده، پیام و پاسخ جدید دیده نمی‌شوند.

### C16. نشتِ جریان میکروفون در race شروع/توقف سریع — قطعی (race)
[WebSpeechRecorder.ts:283-354](web/packages/features/chat/src/audio/WebSpeechRecorder.ts:283): `start()` → `stop()` → `start()` سریع؛ `getUserMedia` اول وقتی resolve می‌شود `recording` دوباره `true` است، `this.stream` رونویسی می‌شود و استریم اول هرگز `stop()` نمی‌شود (چراغ میکروفون روشن می‌ماند). `SilenceTimer` پنج‌ثانیه‌ای هم قبل از `getUserMedia` شروع می‌شود؛ اگر پرامپت مجوز طول بکشد ضبط خودکار متوقف می‌شود. `void recorder().start(...)` در controller catch ندارد.

### C17. STT: وضعیت `ready` بعد از `disconnected` درست نمی‌شود — محتمل
[useChatController.ts:286-298, 578](web/packages/features/chat/src/useChatController.ts:286): بعد از `disconnected` وضعیت دانلود `ready` می‌ماند و `toggleRecording` اجازه‌ی ضبط می‌دهد ولی session مرده است؛ پیش از ضبط باید اتصال دوباره‌ی خودکار یا بلاک شود. در خطای قبل از `ready` هم session بسته نمی‌شود (نشت listener).

## 🟡 متوسط / کیفیت

| # | مورد | محل | برچسب |
|---|---|---|---|
| C18 | `lookupWord` بدون guard برای پاسخ کهنه؛ کلیک سریع روی دو کلمه ← نتیجه‌ی اشتباه | [:860-889](web/packages/features/chat/src/useChatController.ts:860) | قطعی |
| C19 | `requestHint` ضد-دوباره‌کلیک ندارد؛ دکمه‌ی لامپ هنگام `isRequestingHint` غیرفعال نیست؛ `hintsUsedCount` ممکن است دوبار شمرده شود (روی امتیاز اثر دارد) | [:822-852](web/packages/features/chat/src/useChatController.ts:822) | قطعی |
| C20 | Typewriter در `AiChatItem` با هر chunk interval را پاک و دوباره می‌سازد (dep: `chat.message.length`) و هر ۱۸ms setState؛ با `text_done` متن یکباره می‌پرد | [AiChatItem.tsx:43-58](web/packages/features/chat/src/components/AiChatItem.tsx:43) | قطعی |
| C21 | `navigator.clipboard.writeText` بدون `await/catch`؛ حتی در خطا «کپی شد» نشان می‌دهد | [AiChatItem.tsx:69-77](web/packages/features/chat/src/components/AiChatItem.tsx:69) | قطعی |
| C22 | `OnDeviceModelDownloadDialog`: «لغو» فقط دیالوگ را می‌بندد، دانلود ادامه دارد؛ اگر `Content-Length` نباشد (gzip/chunked) نوار پیشرفت همیشه ۰٪ است؛ تعداد بایت ثابت «۱۸٫۴ MB» | [OnDeviceModelDownloadDialog.tsx:27-31](web/packages/features/chat/src/components/OnDeviceModelDownloadDialog.tsx:27)، `cancelOnDeviceModelDownload` [:1069](web/packages/features/chat/src/useChatController.ts:1069) (شاخه‌ی `stageLoadedRef` هرگز اجرا نمی‌شود) | قطعی |
| C23 | `ChatRoute`: sentinel در history؛ خروج با هر مسیری غیر از `goBack` (مثلاً لینک‌های داخلی) entry شبح چت می‌گذارد | [ChatRoute.tsx:64-109](web/apps/client-app/src/routes/ChatRoute.tsx:64) | محتمل |
| C24 | `WordTokenSelectorSheet`: انتخاب با تغییر `sentence` ریست نمی‌شود | [WordTokenSelectorSheet.tsx:23](web/packages/features/chat/src/components/WordTokenSelectorSheet.tsx:23) | محتمل |
| C25 | `FinishConversationDialog`: ایموجی در رشته‌ها (🌟👏✅🎯✨) — خلاف قانون «بدون ایموجی در وب»؛ `useEffect` برای ریست state مشتق‌شده (باید `key` باشد)؛ دیالوگ lazy نیست (۴۴۱ خط) | [FinishConversationDialog.tsx:42-44, 87-94](web/packages/features/chat/src/components/FinishConversationDialog.tsx:42) | قطعی |
| C26 | هیچ دکمه‌ی بازگشت (`AppBackButton` بالا-راست) در `ChatToolbar` نیست؛ فقط «پایان»/back مرورگر | [ChatToolbar.tsx](web/packages/features/chat/src/components/ChatToolbar.tsx) | خلاف AGENTS.md |
| C27 | a11y: دیالوگ‌ها بدون focus-trap/بازگردانی فوکوس/scroll-lock/portal؛ transcript بدون `role="log"` / `aria-live`؛ dock پنهان (translateY) هنوز فوکوس‌پذیر است (نه `inert`) | [GameModal.tsx](web/packages/design-system/src/components/GameModal.tsx)، [GameSheet.tsx](web/packages/design-system/src/components/GameSheet.tsx)، [ChatBottomBar.tsx:71-79](web/packages/features/chat/src/components/ChatBottomBar.tsx:71) | قطعی |

## ⚡ پرفورمنس chat

1. **هر chunk استریم کل صفحه را رندر می‌کند** — `update()` برای هر chunk آرایه‌ی messages را `filter`+`map` و کل state را immutable عوض می‌کند؛ `ChatScreen` ردیف‌ها را memo نمی‌کند، callbackها inline هستند (`onPlayVoice={() => …}`) و ۱۳ sheet/dialog همیشه mount و دوباره reconcile می‌شوند ([ChatScreen.tsx:189-342](web/packages/features/chat/src/ChatScreen.tsx:189)). هر keystroke در حالت TEXT هم همین مسیر. پیشنهاد: `React.memo` برای `AiChatItem/UserChatItem` + callback پایدار با uid، batch کردن chunkها با rAF، بیرون کشیدن state دیالوگ‌ها، `React.lazy` برای `FinishConversationDialog`/`DictionaryDetailSheet`/`WordTokenSelectorSheet`.
2. **`TextShimmer` پشت `motion`** — انیمیشن بی‌نهایت روی `backgroundPosition` (paint هر فریم؛ خلاف قانون transform/opacity، بدون `prefers-reduced-motion`) و کتابخانه‌ی `motion` از طریق barrel `@aispeaking/ui` وارد bundle ورودی می‌شود. در build: chunk ورودی `index-*.js` = **۴۶۸KB / ۱۵۲KB gzip** و حاوی `backgroundPosition`، به‌علاوه chunkهای motion (`layout-fetched` ۳۹KB، `drag-measure` ۱۵KB). یک keyframe CSS ساده همان را بدون وابستگی می‌دهد. ([TextShimmer.tsx:35-62](web/packages/design-system/src/components/TextShimmer.tsx:35))
3. **`backdrop-filter: blur(24-31px)` روی ≥۸ سطح هم‌زمان** (حباب‌ها، dock، toolbar، capsule، modal) در [ChatScreen.css](web/packages/features/chat/src/ChatScreen.css) — روی موبایل متوسط هر فریم اسکرول/استریم هزینه‌بر است.
4. **`ScriptProcessorNode` روی main thread** برای VAD و downsample ([WebSpeechRecorder.ts:373](web/packages/features/chat/src/audio/WebSpeechRecorder.ts:373)) همزمان با رندرهای بالا؛ باید `AudioWorklet`. `downsampleBuffer` در مرز هر بلاک فاز را ریست می‌کند (برای ۴۴٫۱kHz کلیک/کاهش دقت).
5. **حافظه‌ی STT**: Web Worker مشترک هرگز `terminate` نمی‌شود ([onDeviceSttClient.ts:195-209](web/packages/api-client/src/stt/onDeviceSttClient.ts:195)) و مدل ۱۸٫۴MB پس از خروج از chat هم در حافظه می‌ماند؛ هنگام لود مدل ≈۳ نسخه هم‌زمان (chunks + merged + heap WASM) ([cactusStt.worker.ts:111-141,196-203](web/packages/api-client/src/stt/cactusStt.worker.ts:111)). در صورت cache بودن مدل، با هر ورود به chat مدل لود می‌شود حتی اگر کاربر فقط تایپ کند. بدون backpressure برای صف صوت اگر inference از real-time عقب بماند.
6. **`NoiseBg`**: بوم تمام‌صفحه با ۲۲۰۰ `fillRect` و `Math.random` در هر `resize` (بدون debounce) بازرسم و تخصیص مجدد می‌شود؛ با `interactive-widget=resizes-content` باز/بسته شدن کیبورد موبایل دقیقاً در لحظه‌ی انیمیشن آن را فعال می‌کند. دانه‌ها هر بار تغییر شکل می‌دهند (flicker).
7. `AppGuideHost` با listener `scroll` در capture هر اسکرول transcript را می‌شنود و هر بار `setViewport` با آبجکت جدید می‌زند (فقط وقتی guide فعال است).
8. `GameModal`/`GameSheet`: `onDismiss` inline باعث re-subscribe کلید Escape در هر رندر (هر chunk وقتی sheet باز است).

## 🔐 امنیت/استقرار (chat و اپ)

- [cactusStt.worker.ts:179](web/packages/api-client/src/stt/cactusStt.worker.ts:179) کد JS را از Cache API می‌خواند و با `new Function` اجرا می‌کند ← نیاز به `unsafe-eval` در CSP؛ و بدون integrity check. ریسک پایین (same-origin) ولی توصیه: `importScripts`/Subresource-integrity یا hash نسخه.
- `onUnauthorized` ([container.ts:163-166](web/apps/client-app/src/di/container.ts:163)) فقط storage را پاک می‌کند، نه ریدایرکت/آپدیت UI → کاربر به‌صورت بی‌صدا مهمان می‌شود (اشتراک پولی «ناپدید» می‌شود). `executeWithGuestFallback` ([stageRepositoryImpl.ts:272-284](web/packages/api-client/src/repositories/stageRepositoryImpl.ts:272)) هم بی‌صدا توکن را حذف می‌کند.

---

# بخش ۲ — اپ کلاینت و سایر پکیج‌های `web/`

## 🟠 مهم

- **بدون ErrorBoundary / `errorElement`** (grep در کل web و admin: صفر). و دیپلوی با `rsync --delete` chunkهای lazy قدیمی را پاک می‌کند ← جلسه‌ی باز کاربر روی ناوبری بعدی با `ChunkLoadError` صفحه‌ی سفید می‌گیرد. نیاز: ErrorBoundary + retry/`window.location.reload()` برای خطای dynamic import، و ایده‌ی نگه‌داشتن assets نسخه‌ی قبل. ([App.tsx:148-170](web/apps/client-app/src/App.tsx:148))
- **Splash ۱۲۰۰ms تأخیر مصنوعی قبل از شروع درخواست‌ها** ([useSplashController.ts:63-64](web/packages/features/splash/src/useSplashController.ts:63)) — باید `Promise.all([init, minDelay])`؛ هر cold start ۱٫۲ثانیه هدر می‌رود.
- **Home: آبشار + درخواست تکراری** ([useHomeController.ts:209-240](web/packages/features/home/src/useHomeController.ts:209)): tier ← stages ← (subscription ∥ due ∥ user)؛ `subscription status` دوبار (یکی در tier، یکی در HUD). خطای پرتاب‌شده در `loadHome` (try/finally بدون catch) `isLoading` را ابدی می‌کند.
- **Web Push عملاً غیرفعال است** ([webPushManager.ts:24-38](web/apps/client-app/src/notifications/webPushManager.ts:24)): `pushManager.subscribe` هرگز صدا زده نمی‌شود، پس `getSubscription()` همیشه `null` و همیشه توکن تصادفی `web:<uuid>` به سرور ثبت می‌شود (توکنِ قابل ارسال نیست). حتی در صورت subscription، `endpoint` به‌تنهایی کلید/`p256dh` ندارد. ([spec 16](openspec/specs/16-push-notifications/spec.md) را با سرور مقایسه کنید.)
- **یادآور لایتنر** ([leitnerReminderScheduler.ts:138-159,185-187](web/apps/client-app/src/notifications/leitnerReminderScheduler.ts:138)): تطبیق فقط «دقیقه‌ی دقیق»؛ تب در پس‌زمینه/خواب دستگاه = یادآور از دست می‌رود (باید `now >= target && نشده امروز`). interval ۱۵ثانیه‌ای دائمی (تا آخر عمر برنامه، حتی وقتی ساعتی دور است)؛ `dueCount` در لحظه‌ی ذخیره قدیمی است؛ بنر درون‌برنامه + Notification هم‌زمان (دوتایی)؛ listenerهای global هرگز حذف نمی‌شوند.
- **Subscription** ([useSubscriptionController.ts](web/packages/features/subscription/src/useSubscriptionController.ts)): `purchaseSelectedPlan` ضد re-entrancy ندارد (دبل‌تپ = دو checkout)؛ هنگام خطای دریافت پلن‌ها با `DEFAULT_SUBSCRIPTION_PLANS` (id ثابت) قابل خرید است؛ تخفیف برای پلنِ زمان اعتبارسنجی معتبر شده و با تغییر پلن بنر قیمت کهنه می‌ماند؛ `dynamicDiscountToken` ذخیره می‌شود ولی هرگز به checkout نمی‌رود؛ پاسخ‌های promo ممکن است نامرتب برسند.
- **Guest**: هیچ جایی در web `saveLocalGuestProgress`/`COMPLETE_STAGE_LOCALLY` را dispatch نمی‌کند (فقط تعریف و handler). **محتمل — نیاز به تأیید با سرور**: پیشرفت مهمانِ بعد از ارزیابی چطور ثبت می‌شود؟ و `addCardToLeitner`/`requestHint` در chat tier را چک نمی‌کنند (ممکن است برای مهمان ۴۰۱ بزنند؛ قاعده‌ی «گاردِ بدون ۴۰۱ برای مهمان»). در `loadStage` فقط پروفایل gated است.

## 🟡 متوسط

- [useLoginController.ts:93-97](web/packages/features/auth/src/useLoginController.ts:93): `clearTimer()` (side-effect) داخل updater `setState`؛ شمارش با tick (در پس‌زمینه عقب می‌افتد)؛ cooldown سرور `clamp(30..60)` می‌شود؛ `otp.length < 4` در حالی که ورودی تا ۵ رقم.
- [useSplashController.ts:152-157](web/packages/features/splash/src/useSplashController.ts:152): مسیر announcement با `toLowerCase()` (اگر شناسه حساس به حروف باشد خراب می‌شود).
- [main.tsx:9](web/apps/client-app/src/main.tsx:9): `data-app-build="bc762b6-2"` ثابت (قدیمی)؛ build id باید از vite define بیاید.
- `sw.js` فقط push دارد: **هیچ cache/offline/ورژن‌بندی** (PWA بدون shell cache)؛ `notificationclick` اجازه‌ی `openWindow` به URL دلخواه payload می‌دهد (origin را allowlist کنید).
- `vite.config.ts`: بدون `manualChunks`/visualizer/sourcemap؛ proxy پیش‌فرض به staging.
- `HttpClient` بدون retry/backoff، dedupe، یا cache؛ تایم‌اوت یکسان ۱۵s.
- `useIsDesktop` در ChatScreen باعث دو لایه‌ی تصویر پس‌زمینه‌ی تمام‌اندازه در دسکتاپ (backdrop + stage-bg)؛ `url(${backgroundUrl})` بدون quote/escape (آدرس با فاصله/پرانتز می‌شکند).

---

# بخش ۳ — پنل ادمین (`admin-web/`)

## 🟠 مهم

- **توکن ادمین در query string وب‌سوکت** ([client.ts:349-354](admin-web/src/api/client.ts:349)): `/api/admin/stt/live?token=…` در لاگ nginx/proxy ثبت می‌شود. بهتر: ticket کوتاه‌عمر یا پروتکل `Sec-WebSocket-Protocol`. به‌علاوه JWT ادمین در `localStorage` (در معرض XSS).
- **جستجوی کاربران بدون debounce/لغو و بدون محافظ race** ([UsersPage.tsx:44-63](admin-web/src/pages/UsersPage.tsx:44)): هر کلید = درخواست؛ پاسخ قدیمی‌تر ممکن است نتیجه‌ی جدیدتر را بازنویسی کند. هیچ `AbortController` در کل پنل صفحات نیست (فقط `LandingPricing`). الگو در بقیه‌ی صفحات (`AuditLogs`, `PromoCodes`, `StagesList`) هم تکرار شده — **محتمل** (فقط Users را کامل خواندم).
- **ارسال Push به همه بدون تأیید** ([NotificationsPage.tsx:203-246](admin-web/src/pages/NotificationsPage.tsx:203)): پیش‌فرض target = `topic: AISpeakingPublic` (همه‌ی کاربران)، بدون مودال تأیید. تنها `window.confirm` کل پنل برای حذف اطلاعیه است؛ حذف مرحله/پرومو مودال دارند، ولی ارسال همگانی و تعلیق/اعطای اشتراک (`UserDetailModal`, `GrantSubscriptionModal`) باید بررسی شود.
- **آپلود تصویر فقط با `file.type.startsWith('image/')`** ([ImageDropzone.tsx:29-37](admin-web/src/components/stages/ImageDropzone.tsx:29)): `image/svg+xml` عبور می‌کند. **نیاز به تأیید سمت سرور**: اگر `/uploads` هم‌origin با ادمین سرو شود، SVG مخرب = XSS ذخیره‌شده؛ سرور باید نوع/محتوا را اعتبارسنجی و `Content-Disposition`/CSP بگذارد.
- **VoiceLab**: `ws.onclose` از `isRecording` کهنه (closure) می‌خواند؛ همیشه false ([VoiceLabPage.tsx:422-426](admin-web/src/pages/VoiceLabPage.tsx:422))؛ بدون reconnect؛ `ScriptProcessor`؛ `handleCopyLink` بدون catch؛ فایل ۱٬۴۶۴ خطی با ده‌ها state (باید شکسته شود، `filteredVoices` بدون `useMemo`).
- **`ApiClient.request`** ([client.ts:105-153](admin-web/src/api/client.ts:105)): بدون timeout؛ اگر بدنه‌ی `null` برگردد `json.errorMessage` پرتاب TypeError می‌شود؛ ریدایرکت ۴۰۱ با `window.location.href` (reload کامل)؛ پاسخ ۲۰۰ با `errorCode` در بدنه (که اپ کلاینت مدیریت می‌کند) نادیده گرفته می‌شود — **نیاز به تأیید رفتار سرور**.
- **`AuthContext`** ([AuthContext.tsx:17-34](admin-web/src/context/AuthContext.tsx:17)): هر خطای `getMe` (حتی قطع شبکه‌ی گذرا) `admin=null` می‌کند → ادمین به صفحه‌ی لاگین می‌رود در حالی که توکن معتبر است؛ وضعیت اولیه از `localStorage` بدون تأیید (`isAuthenticated` قبل از `verifyAuth`).

## 🟡 کیفیت

- `catch (err: any)` در ~۳۰ جا؛ `any` در `firebasePush.ts`، `client.ts`؛ بدون `unknown` + type guard.
- `admin-web` اسکریپت `typecheck`/`test`/`lint` ندارد (build فقط `tsc && vite build`)؛ هیچ تستی؛ Tailwind v3 در ادمین ولی v4 در وب (دو سیستم طراحی).
- `key={idx}` در لیست‌های داینامیک ([NotificationsPage.tsx:824](admin-web/src/pages/NotificationsPage.tsx:824)، [VoiceLabPage.tsx:914,1335](admin-web/src/pages/VoiceLabPage.tsx:914)).
- `h-[calc(100vh-7.5rem)]` ([StageEditorPage.tsx:521](admin-web/src/pages/StageEditorPage.tsx:521)) → `dvh` در موبایل.
- ایموجی در رشته‌ها (`'تست مستقیم … 🔔'`)؛ `console.*` باقی‌مانده در ۸ جا؛ رشته‌ی راهنما با `localStorage.getItem('fcm_web_token')` در UI.
- صفحات بزرگ: `VoiceLabPage` (1464)، `NotificationsPage` (846)، `AnnouncementsPage` (838)، `PromoCodesPage` (586)، `StageEditorPage` (585).

---

# اولویت پیشنهادی

1. **C1** (retry)، **C2+C3** (callback پایان صدا + guard ضبط/ارزیابی)، **C4** (پایان حین استریم)، **C6** (SSE timeout/۴۰۱) — باگ‌های مستقیم کاربر در chat.
2. **C7/C8/C9/C10** — رفتار ورودی/history.
3. **C11/C12/C20 + پرفورمنس ۱-۳** — سرعت شروع و روانی استریم.
4. ErrorBoundary + chunk-load recovery، splash، Web Push، یادآور لایتنر.
5. پنل: token WS، debounce/abort، تأیید ارسال همگانی، آپلود SVG.

---

# وضعیت رفع (۱۳ دسامبر ۲۰۲۶، شاخه `fix/chat-review-fixes`، کامیت نشده)

**رفع‌شده (با تست vitest):** C1, C2, C3, C4, C5, C6, C7, C8, C9, C10, C11, C12, C13, C14, C15*, C16, C18, C19, C20, C21, C22, C25, C26, C27 + memo/lazy/TextShimmer بدون `motion`.
\* C15 تست واحد اختصاصی ندارد (نیازمند بررسی مرورگر).

**عمداً رد شد:** C17, C23, C24، موارد «محتمل» و «نیازمند تأیید سرور»، پرفورمنس ۳–۸، بخش‌های امنیت، بخش ۲ و ۳ (admin-web).
- C4: به‌جای abort، «پایان» در حین استریم غیرفعال/رد می‌شود (abort نوبت یتیم و `turnsCount` ناسازگار می‌سازد).
- تضاد با spec 07: وقتی `objectiveCompleted=false` یوزکیس بدون فراخوانی سرور نتیجه‌ی محلی می‌دهد، ولی spec می‌گوید سرور ۰ ستاره ثبت کند. حدس زده نشد؛ نیاز به تصمیم.

**راستی‌آزمایی نشده:** Playwright (۱۲۸۰×۹۰۰ و ۳۹۰×۸۴۴، تم تاریک/روشن، سناریوهای ارسال/retry/ضبط/پایان حین استریم)، فوکوس کیبورد iOS، STT واقعی Whistle.

---

# فاز A — راستی‌آزمایی مرورگر (۱۳ دسامبر ۲۰۲۶، شاخه `fix/chat-review-fixes`، کامیت نشده)

**محیط:** استیجینگ (`staging.aispeaking.ir`) در زمان تست `502 Bad Gateway` می‌داد و فایل‌های مدل STT (Cactus/Whistle) در ریپو نیست؛ بنابراین سناریو با Playwright روی dev server واقعی کلاینت و با **mock کنترل‌شده‌ی API/SSE و Worker جعلی STT** (با همان پروتکل پیام) اجرا شد. حساب `09152413498` / `87799` استفاده نشد (backend در دسترس نبود). UI، کنترلر، موتور پخش، ضبط‌کننده‌ی میکروفون (fake device کروم) و کلاینت STT واقعی بودند.

**سناریو (۱۲۸۰×۹۰۰ و ۳۹۰×۸۴۴، تم روشن و تاریک، هر ۴ ترکیب):** ارسال متن، retry بعد از قطع شبکه، ضبط صدا و ارسال متن STT، «پایان» حین استریم (غیرفعال)، «پایان» بعد از تکمیل هدف (دقیقاً یک `/evaluate`)، اسکرول خودکار. نتیجه: ۰ `console.error`/`pageerror` در هر ۴ ترکیب.

**باگ پیدا و رفع‌شده — C15 (اسکرول خودکار):** در مرورگر، بعد از چند پیام، نمای چت ~۲۰۰px بالاتر از انتها می‌ماند. دو علت: (۱) رشد ارتفاع ردیف پس از آخرین تغییر طول متن (typewriter/چیپ‌های اکشن) هیچ افکتی را فعال نمی‌کرد؛ (۲) رویداد `scroll` برنامه‌ای با تأخیر می‌رسید و چون محتوا رشد کرده بود، اشتباهاً «کاربر دور شد» ثبت می‌شد. رفع: `useStickToBottomOnResize` (ResizeObserver) + `deriveUserScrolledAway` (فقط حرکت رو به بالا نیت کاربر است). تست‌های واحد هر دو قبل از اصلاح fail بودند.

**اندازه‌ی chunk ورودی:** قبل ۴۶۸KB / ۱۵۲KB gzip ← الان **۳۶۹٫۳KB / ۱۱۵٫۱KB gzip** (chunkهای `motion` دیگر وجود ندارند).

**هنوز راستی‌آزمایی نشده:** STT واقعی Whistle، فوکوس کیبورد iOS، backend زنده (استیجینگ ۵۰۲).

---

# فاز B — باقی‌مانده‌ی chat (۱۳ دسامبر ۲۰۲۶، شاخه `fix/chat-review-fixes`)

**محیط:** در این فاز استیجینگ بالا بود؛ بخش‌های مرورگر با سرور واقعی (مهمان و حساب تست `09152413498`/`87799`) و مدل واقعی Whistle راستی‌آزمایی شد.

| مورد | وضعیت | توضیح |
|---|---|---|
| C17 STT بعد از `disconnected` | **fixed** | ضبط روی session مرده شروع نمی‌شود؛ اتصال مجدد خودکار + پیام «چند لحظه‌ی دیگر دوباره بزن». در خطای قبل از ready، session بسته و از `sessionRef` حذف می‌شود. تست واحد (قبلاً fail). |
| C23 ChatRoute / sentinel | **fixed** (بازتولید شد) | راه خروج: بنر یادآور لایتنر (`navigate('/leitner')`). بعد از برگشت، گارد دوم روی گارد قدیمی انباشته می‌شد و «خروج از مرحله» روی چت شبح می‌ماند. با `deriveChatGuardInit` گارد موجود پذیرفته می‌شود؛ در مرورگر واقعی تأیید شد (خروج → `/home`). |
| C24 WordTokenSelectorSheet | **fixed** | `key={sentence}`؛ تست واحد. |
| blur سنگین | **fixed** | از ۸+ لایه‌ی هم‌زمان (و ۴ chip/کپی برای هر پیام) به حداکثر ۴ لایه در موبایل (capsule، مرکز dock یا فیلد متن، capsule متن STT، toast)؛ در دسکتاپ یک لایه‌ی اضافه‌ی `glass-stage`. chip/کپی/دکمه‌های کناری/هدف/پایان با لایه‌ی پس‌زمینه‌ی نیمه‌مات جایگزین شدند. |
| NoiseBg | **fixed** | دانه‌ها seeded و پایدار (prefix-stable)، debounce ۱۵۰ms، بدون redraw وقتی اندازه/تم عوض نشده. |
| AppGuideHost | **fixed** | listener فقط وقتی guide فعال است (از قبل)؛ حالا rAF-coalesce و setterهای bail-out (بدون رندر در اسکرول بی‌حرکت). |
| worker مدل STT | **fixed** | `releaseOnDevice()` در unmount → `worker.terminate()`؛ cache مدل دست‌نخورده. backpressure: Worker پس از هر بلاک `audio-ack` می‌فرستد و کلاینت بیش از ~۸ ثانیه صوت پردازش‌نشده را صف نمی‌کند. |
| AudioWorklet | **skipped** | ریسک متوسط: ماژول worklet جداگانه (CSP/بیلد)، بازنویسی VAD/downsample، رفتار Safari/iOS که اینجا قابل تست نیست. پیشنهاد: کار جدا با تست روی دستگاه واقعی. (مشکل ریست فاز `downsampleBuffer` هم همان‌جا حل شود.) |
| `new Function` در worker | **fixed** | SHA-256 پین‌شده برای `cactus.js` و `cactus.wasm` + بارگذاری از Blob module (بدون `unsafe-eval`). با مدل واقعی روی استیجینگ تست شد (ready + ضبط، بدون خطا). **نگهداری:** با ارتقای `cactus/v4.2.2` باید digestها در `cactusLoader.ts` هم عوض شوند. CSP سایت هنوز باید `wasm-unsafe-eval` و `blob:` را مجاز کند. |
| `onUnauthorized` | **fixed** | spec 04 درباره‌ی انقضای نشست ساکت است (تضاد نیست)؛ رفتار: پاک‌کردن توکن، یک‌بار اطلاع‌رسانی، هدایت به `/login` + هشدار فارسی؛ برای مهمان (بدون توکن) و روی مسیرهای `/`، `/intro`، `/login` اعلام نمی‌شود. با حساب تست و توکن خراب در مرورگر تأیید شد. |
| `executeWithGuestFallback` | **partially** | داده‌ی مرحله‌ها همچنان برای توکن نامعتبر با درخواست مهمان بازیابی می‌شود (رفتار صفحه حفظ شد) ولی چون 401 اول به `onUnauthorized` می‌رسد، کاربر دیگر بی‌صدا مهمان نمی‌ماند. |

**باگ‌های اضافه‌ی پیدا و رفع‌شده در مرورگر:** C15 (فاز A)؛ و در دسکتاپ، فوکوس textarea باعث اسکرول `.chat-screen` (به‌خاطر backdrop بزرگ‌تر از قاب) و بالا رفتن کل stage حدود ۹۰px می‌شد ← `overflow: clip`.

**مشاهده‌ی ثبت‌شده برای فاز C:** `subscriptions/status` هنگام لود چت دو بار صدا زده می‌شود (در dev با StrictMode؛ روی build بررسی نشده).

**راستی‌آزمایی تکمیلی روی build تولیدی (`vite preview`, سرور واقعی):**
- CSP: روی `staging.aispeaking.ir/app/` هیچ هدر `Content-Security-Policy` برگردانده نمی‌شود، پس Blob module و WASM الان مسدود نیستند. اگر بعداً CSP اضافه شود باید `script-src blob:` / `worker-src blob:` و `'wasm-unsafe-eval'` را شامل شود (**needs-server/nginx در آینده**).
- Worker باندل‌شده با مدل واقعی: دانلود/ready (~۱۲ثانیه) و ضبط بدون خطا.
- digestهای پین‌شده از فایل‌های استیجینگ گرفته شد؛ پروداکشن باید دقیقاً همان بایت‌ها را در `cactus/v4.2.2` سرو کند، وگرنه STT با `IntegrityError` شکست می‌خورد. iOS Safari (import از Blob داخل module worker) تست نشده.
- مسیر کاربر ثبت‌نام‌شده (حساب تست، سرور واقعی): home ← چت (ارسال نوبت، درخواست راهنما، «پایان») ← leitner ← profile ← subscription ← leaderboard ← stages ← home: بنر انقضا هیچ‌گاه ظاهر نشد، توکن ماند، هیچ پاسخ ۴۰۱/۴xx نبود، صفر `console.error`. ارزیابی با هدف کامل‌شده روی سرور واقعی اجرا نشد (LLM واقعی هدف را تضمین‌شده کامل نمی‌کند).
- در سناریوی «توکن خراب»، کروم خودِ ۴۰۱ شبکه را به‌صورت `console.error` ثبت می‌کند (اجتناب‌ناپذیر)؛ صفر خطا فقط برای سناریوهای عادی صادق است.

**صداقت درباره‌ی تست‌ها:** تغییرات `overflow: clip` و کاهش blur تست واحد ندارند (فقط مرورگر). برای `chatHistoryGuard` و `sessionExpiry` تست هم‌زمان با ماژول جدید نوشته شد (یعنی «fail قبل از اصلاح» = نبودن ماژول)؛ رفتار C23 در مرورگر قبل/بعد از اصلاح واقعاً مقایسه شد.
