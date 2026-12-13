# موارد باقی‌مانده‌ی بررسی کد React — اپ وب (`web/`) و پنل ادمین (`admin-web/`)

تاریخ به‌روزرسانی: ۱۳ دسامبر ۲۰۲۶. موارد حل‌شده‌ی chat (C1 تا C27 به‌جز موارد زیر، به‌علاوه‌ی C15، C17، C23، C24، پرفورمنس و امنیت worker و ۴۰۱) از این سند حذف شده‌اند؛ تاریخچه‌ی آن‌ها در git (شاخه‌ی `fix/chat-review-fixes`) است.

## باقی‌مانده‌ی chat

- **AudioWorklet** به‌جای `ScriptProcessorNode` در `WebSpeechRecorder.ts` — عمداً رد شد (ریسک متوسط: ماژول worklet جدا، CSP/بیلد، بازنویسی VAD/downsample، رفتار iOS). به‌علاوه ریست فاز `downsampleBuffer` در مرز بلاک‌ها (کلیک/کاهش دقت در ۴۴٫۱kHz) همان‌جا حل شود.
- **`executeWithGuestFallback`** ([stageRepositoryImpl.ts](web/packages/api-client/src/repositories/stageRepositoryImpl.ts)) — نیمه‌رفع: کاربر دیگر بی‌صدا مهمان نمی‌شود، ولی داده‌ی مرحله‌ها هنوز با درخواست مهمان بازیابی می‌شود.
- **راستی‌آزمایی‌نشده:** iOS Safari (import از Blob در module worker، فوکوس کیبورد)؛ ارزیابی با هدف کامل‌شده روی سرور واقعی؛ `subscriptions/status` دو بار هنگام لود چت (در dev با StrictMode دیده شد، روی build بررسی نشده).

## نیازمند تغییر سمت سرور/استقرار (تغییری داده نشده)

- اگر CSP اضافه شود: `script-src blob:`، `worker-src blob:` و `'wasm-unsafe-eval'` لازم است (الان CSP وجود ندارد).
- پروداکشن باید فایل‌های `cactus/v4.2.2` را با همان بایت‌های استیجینگ سرو کند (digestها در [cactusLoader.ts](web/packages/api-client/src/stt/cactusLoader.ts) پین شده‌اند؛ با ارتقای نسخه باید عوض شوند).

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

---

# اولویت پیشنهادی

1. فاز C: ErrorBoundary و بازیابی خطای chunk، splash، home، subscription، یادآور لایتنر، Web Push، موارد کوچک، بررسی مهمان.
2. فاز D (پنل): توکن WS، debounce/abort، تأیید ارسال همگانی، آپلود تصویر، VoiceLab، ApiClient/AuthContext، کیفیت کد.
