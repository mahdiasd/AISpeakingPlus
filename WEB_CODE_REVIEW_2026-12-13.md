# موارد باقی‌مانده از بررسی کد React — اپ وب (`web/`) و پنل ادمین (`admin-web/`)

تاریخ به‌روزرسانی: ۱۳ دسامبر ۲۰۲۶

موارد برطرف‌شده‌ی بخش `chat` (از C1 تا C27 به‌جز موارد زیر، به‌همراه C15، C17، C23، C24، بهینه‌سازی‌های پرفورمنس، امنیت worker و خطای ۴۰۱) از این سند حذف شده‌اند؛ تاریخچه‌ی کامل آن‌ها در شاخه‌ی `fix/chat-review-fixes` در Git موجود است.

## موارد باقی‌مانده در بخش چت (`chat`)

- **جایگزینی `ScriptProcessorNode` با `AudioWorklet` در `WebSpeechRecorder.ts`:** این تغییر عمداً کنار گذاشته شد؛ زیرا ریسک متوسطی دارد (نیاز به ماژول worklet جداگانه، مسائل مربوط به CSP و بیلد، بازنویسی VAD و downsample، و تفاوت‌های رفتاری در iOS). با این حال، مشکل ریست شدن فاز `downsampleBuffer` در مرز بلاک‌ها (که در نرخ ۴۴٫۱ کیلوهرتز باعث صدای کلیک یا افت دقت می‌شود) باید در همان فایل برطرف شود.
- **متد `executeWithGuestFallback` در [stageRepositoryImpl.ts](web/packages/api-client/src/repositories/stageRepositoryImpl.ts):** این مورد به‌صورت نیمه‌کامل اصلاح شده است؛ یعنی کاربر دیگر به‌طور نامحسوس به حالت مهمان تغییر وضعیت نمی‌دهد، اما داده‌های مرحله‌ها همچنان با درخواست مهمان واکشی می‌شوند.
- **موارد راستی‌آزمایی‌نشده:**
  - عملکرد در iOS Safari (به‌ویژه `import` از Blob داخل module worker و فوکوس کیبورد)
  - ارزیابی با هدف تکمیل‌شده روی سرور واقعی
  - فراخوانی دو باره‌ی `subscriptions/status` هنگام بارگذاری چت (این مورد در محیط توسعه با `StrictMode` مشاهده شده، اما روی بیلد نهایی بررسی نشده است)

## موارد نیازمند تغییر در سمت سرور یا استقرار (تغییری اعمال نشده)

- در حال حاضر هدر CSP تنظیم نشده است، اما در صورت اضافه‌شدن آن باید مقادیر `script-src blob:`، `worker-src blob:` و `'wasm-unsafe-eval'` مجاز شوند.
- محیط پروداکشن باید فایل‌های `cactus/v4.2.2` را دقیقاً با همان بایت‌های محیط استیجینگ سرو کند؛ زیرا مقدار digest آن‌ها در [cactusLoader.ts](web/packages/api-client/src/stt/cactusLoader.ts) پین شده است و هنگام ارتقای نسخه باید به‌روزرسانی شوند.

---

# بخش ۲ — اپلیکیشن کلاینت و سایر پکیج‌های `web/`

## 🟠 اولویت بالا (مهم)

- **نبودِ `ErrorBoundary` و `errorElement`:** در کل کدهای `web` و `admin-web` هیچ `ErrorBoundary` یا `errorElement` تعریف نشده است. از طرفی، استقرار با دستور `rsync --delete` فایل‌های chunk قدیمیِ لود تنبل (lazy) را پاک می‌کند؛ بنابراین اگر کاربری یک نشست باز داشته باشد، در ناوبری بعدی با خطای `ChunkLoadError` و صفحه‌ی سفید روبه‌رو می‌شود. راه‌حل: افزودن `ErrorBoundary` با قابلیت تلاش مجدد یا `window.location.reload()` برای خطاهای dynamic import، و همچنین نگه‌داشتن فایل‌های asset نسخه‌ی قبلی هنگام استقرار. ([App.tsx:148-170](web/apps/client-app/src/App.tsx:148))
- **تأخیر مصنوعی ۱۲۰۰ میلی‌ثانیه‌ای در Splash پیش از شروع درخواست‌ها:** در [useSplashController.ts:63-64](web/packages/features/splash/src/useSplashController.ts:63) در هر بار اجرای سرد (cold start)، ۱٫۲ ثانیه زمان پیش از شروع درخواست‌ها تلف می‌شود. این بخش باید با `Promise.all([init, minDelay])` موازی‌سازی شود.
- **آبشار درخواست‌ها و فراخوانی تکراری در صفحه‌ی خانه (Home):** در [useHomeController.ts:209-240](web/packages/features/home/src/useHomeController.ts:209) ترتیب اجرا به‌صورت `tier ← stages ← (subscription ∥ due ∥ user)` است و وضعیت اشتراک (`subscription status`) دو بار درخواست می‌شود (یک بار در `tier` و بار دیگر در `HUD`). افزون بر این، اگر در `loadHome` خطایی رخ دهد، به‌دلیل نبودِ بلوک `catch` در ساختار `try/finally`، وضعیت `isLoading` برای همیشه `true` باقی می‌ماند.
- **از کار افتادن عملی Web Push:** در [webPushManager.ts:24-38](web/apps/client-app/src/notifications/webPushManager.ts:24) متد `pushManager.subscribe` هرگز فراخوانی نمی‌شود؛ در نتیجه `getSubscription()` همیشه `null` برمی‌گرداند و یک توکن تصادفی با قالب `web:<uuid>` برای سرور ثبت می‌شود که امکان ارسال اعلان به آن وجود ندارد. حتی در صورت وجود subscription، ارسال `endpoint` به‌تنهایی کافی نیست و کلید/`p256dh` نیز لازم است. (مقایسه‌ی [spec 16](openspec/specs/16-push-notifications/spec.md) با پیاده‌سازی سرور ضروری است.)
- **مشکلات زمان‌بندی یادآور لایتنر:** در [leitnerReminderScheduler.ts:138-159,185-187](web/packages/client-app/src/notifications/leitnerReminderScheduler.ts:138) چند ایراد وجود دارد:
  - تطبیق زمان فقط بر پایه‌ی «دقیقه‌ی دقیق» انجام می‌شود؛ بنابراین اگر تب در پس‌زمینه باشد یا دستگاه به خواب برود، یادآور از دست می‌رود (شرط درست باید `now >= target` و ارسال‌نشدن در روز جاری باشد).
  - یک `interval` دائمی ۱۵ ثانیه‌ای در کل طول عمر برنامه فعال می‌ماند، حتی زمانی که تا زمان یادآور ساعت‌ها فاصله است.
  - مقدار `dueCount` مربوط به لحظه‌ی ذخیره است و به‌روز نیست.
  - بنر درون‌برنامه‌ای و `Notification` سیستم هم‌زمان و به‌صورت دوتایی نمایش داده می‌شوند.
  - شنونده‌های سراسری (global listeners) هرگز پاک‌سازی نمی‌شوند.
- **مشکلات منطق اشتراک (Subscription):** در [useSubscriptionController.ts](web/packages/features/subscription/src/useSubscriptionController.ts):
  - متد `purchaseSelectedPlan` محافظ جلوگیری از اجرای هم‌زمان (re-entrancy) ندارد و با دو بار لمس سریع، دو فرآیند checkout اجرا می‌شود.
  - هنگام خطا در دریافت پلن‌ها، امکان خرید با لیست پیش‌فرض `DEFAULT_SUBSCRIPTION_PLANS` (با شناسه‌ی ثابت) همچنان باز است.
  - کد تخفیف فقط برای پلنِ زمانِ اعتبارسنجی بررسی می‌شود و در صورت تغییر پلن، بنر قیمت با اطلاعات قدیمی باقی می‌ماند.
  - مقدار `dynamicDiscountToken` ذخیره می‌شود اما هرگز به مرحله‌ی checkout ارسال نمی‌شود.
  - پاسخ‌های درخواست‌های کد تخفیف (promo) ممکن است خارج از ترتیب ارسال برگردند.
- **وضعیت کاربر مهمان (Guest):** در هیچ‌کجای پروژه‌ی `web` اکشن‌های `saveLocalGuestProgress` یا `COMPLETE_STAGE_LOCALLY` فراخوانی (dispatch) نمی‌شوند و فقط تعریف و handler آن‌ها وجود دارد. **مورد احتمالی (نیازمند تأیید با سرور):** پیشرفت کاربر مهمان پس از ارزیابی چگونه ثبت می‌شود؟ همچنین متدهای `addCardToLeitner` و `requestHint` در چت، سطح دسترسی (tier) را بررسی نمی‌کنند و ممکن است برای کاربر مهمان با خطای ۴۰۱ مواجه شوند (برخلاف قاعده‌ی گارد بدون ۴۰۱ برای مهمان). در `loadStage` نیز تنها بخش پروفایل محدود شده است.

## 🟡 اولویت متوسط

- **اشکالات کنترلر ورود:** در [useLoginController.ts:93-97](web/packages/features/auth/src/useLoginController.ts:93)، متد `clearTimer()` (به‌عنوان اثر جانبی) داخل تابع به‌روزرسانی `setState` فراخوانی شده است؛ شمارش معکوس بر پایه‌ی tick انجام می‌شود و در پس‌زمینه عقب می‌افتد؛ زمان انتظار (cooldown) سرور بین ۳۰ تا ۶۰ ثانیه محدود (`clamp`) می‌شود؛ و شرط `otp.length < 4` برقرار است در حالی که ورودی تا ۵ رقم می‌پذیرد.
- **تبدیل حروف در مسیر announcement:** در [useSplashController.ts:152-157](web/packages/features/splash/src/useSplashController.ts:152)، مسیر announcement با `toLowerCase()` تبدیل می‌شود که در صورت حساس بودن شناسه به حروف بزرگ و کوچک، دچار خطا خواهد شد.
- **ثابت بودن شناسه‌ی بیلد:** در [main.tsx:9](web/apps/client-app/src/main.tsx:9)، مقدار `data-app-build="bc762b6-2"` به‌صورت ثابت و قدیمی درج شده است؛ شناسه‌ی بیلد باید از طریق `define` در تنظیمات Vite تزریق شود.
- **نبودِ کش و کنترل امنیتی در `sw.js`:** سرویس‌ورکر فقط بخش push را پوشش می‌دهد و هیچ‌گونه کش، پشتیبانی آفلاین یا نسخه‌بندی (PWA بدون shell cache) ندارد. افزون بر این، رویداد `notificationclick` اجازه‌ی `openWindow` به هر نشانی دلخواهی را از داخل payload می‌دهد که باید originهای مجاز در آن محدود (allowlist) شوند.
- **کمبودهای `vite.config.ts`:** تنظیمات فاقد `manualChunks`، ابزار `visualizer` و `sourcemap` است و پراکسی پیش‌فرض آن به محیط staging متصل است.
- **کمبودهای `HttpClient`:** قابلیت‌های تلاش مجدد با backoff، جلوگیری از درخواست تکراری (dedupe) یا کش پیاده‌سازی نشده‌اند و تایم‌اوت برای همه‌ی درخواست‌ها به‌صورت یکسان ۱۵ ثانیه است.
- **مشکل پس‌زمینه در `ChatScreen`:** استفاده از `useIsDesktop` باعث می‌شود در نمای دسکتاپ دو لایه‌ی تصویر پس‌زمینه‌ی تمام‌صفحه (`backdrop` و `stage-bg`) هم‌زمان رندر شوند. همچنین نوشتن `url(${backgroundUrl})` بدون کوتیشن یا escape کردن، در نشانی‌های دارای فاصله یا پرانتز باعث شکستن استایل می‌شود.

---

# بخش ۳ — پنل ادمین (`admin-web/`)

## 🟠 اولویت بالا (مهم)

- **ارسال توکن ادمین در query string وب‌سوکت:** در [client.ts:349-354](admin-web/src/api/client.ts:349)، نشانی `/api/admin/stt/live?token=…` در لاگ‌های nginx و پراکسی ثبت می‌شود. روش امن‌تر استفاده از ticket کوتاه‌عمر یا هدر `Sec-WebSocket-Protocol` است. افزون بر این، نگهداری JWT ادمین در `localStorage` آن را در معرض حملات XSS قرار می‌دهد.
- **جست‌وجوی کاربران بدون debounce، لغو درخواست و محافظ race condition:** در [UsersPage.tsx:44-63](admin-web/src/pages/UsersPage.tsx:44)، با فشردن هر کلید یک درخواست ارسال می‌شود و ممکن است پاسخ قدیمی‌تر نتیجه‌ی جدیدتر را بازنویسی کند. در کل صفحات پنل به‌جز `LandingPricing` از `AbortController` استفاده نشده است. **مورد احتمالی:** این الگو در صفحه‌های دیگر مانند `AuditLogs`، `PromoCodes` و `StagesList` نیز تکرار شده است (در این بررسی فقط فایل `UsersPage` به‌طور کامل خوانده شده است).
- **ارسال همگانی اعلان (Push) بدون پنجره‌ی تأیید:** در [NotificationsPage.tsx:203-246](admin-web/src/pages/NotificationsPage.tsx:203)، هدف پیش‌فرض روی `topic: AISpeakingPublic` (تمامی کاربران) تنظیم شده و هیچ مودال تأییدی پیش از ارسال نمایش داده نمی‌شود. در کل پنل تنها یک `window.confirm` برای حذف اطلاعیه وجود دارد؛ حذف مرحله و کد تخفیف مودال تأیید دارند، اما ارسال همگانی اعلان و همچنین تعلیق کاربر یا اعطای اشتراک (`UserDetailModal` و `GrantSubscriptionModal`) باید بازبینی شوند.
- **اعتبارسنجی ناکافی در آپلود تصویر:** در [ImageDropzone.tsx:29-37](admin-web/src/components/stages/ImageDropzone.tsx:29)، بررسی فقط با `file.type.startsWith('image/')` انجام می‌شود که فایل‌های `image/svg+xml` را نیز عبور می‌دهد. **نیازمند بررسی سمت سرور:** اگر مسیر `/uploads` روی همان دامنه‌ی (same-origin) پنل ادمین سرو شود، آپلود SVG مخرب می‌تواند منجر به XSS ذخیره‌شده شود؛ سرور باید نوع و محتوای فایل را اعتبارسنجی کرده و هدرهای `Content-Disposition` و CSP مناسب را تنظیم کند.
- **مشکلات صفحه‌ی VoiceLab:** در [VoiceLabPage.tsx:422-426](admin-web/src/pages/VoiceLabPage.tsx:422)، رویداد `ws.onclose` مقدار قدیمی `isRecording` را از closure می‌خواند که همیشه `false` است؛ مکانیزم اتصال مجدد (reconnect) وجود ندارد؛ از `ScriptProcessor` منسوخ استفاده شده؛ متد `handleCopyLink` فاقد `catch` است؛ و کل صفحه در یک فایل ۱۴۶۴ خطی با ده‌ها state نوشته شده که باید به کامپوننت‌های کوچک‌تر شکسته شود (ضمن اینکه `filteredVoices` بدون `useMemo` محاسبه می‌شود).
- **خطاها و کاستی‌های `ApiClient.request`:** در [client.ts:105-153](admin-web/src/api/client.ts:105)، هیچ تایم‌اوتی تنظیم نشده است؛ اگر بدنه‌ی پاسخ `null` باشد، خواندن `json.errorMessage` خطای `TypeError` ایجاد می‌کند؛ در خطای ۴۰۱ ریدایرکت با `window.location.href` انجام می‌شود که بارگذاری کامل صفحه را در پی دارد؛ و پاسخ‌های ۲۰۰ دارای `errorCode` در بدنه (که در اپ کلاینت مدیریت می‌شوند) نادیده گرفته می‌شوند (**رفتار سرور در این مورد نیازمند بررسی است**).
- **رفتار نادرست `AuthContext`:** در [AuthContext.tsx:17-34](admin-web/src/context/AuthContext.tsx:17)، هرگونه خطا در فراخوانی `getMe` (حتی یک قطعی گذرای شبکه) مقدار `admin` را `null` می‌کند و ادمین را با وجود معتبر بودن توکن به صفحه‌ی ورود هدایت می‌کند. همچنین وضعیت اولیه پیش از اجرای `verifyAuth`، بدون اعتبارسنجی از `localStorage` خوانده می‌شود.

## 🟡 کیفیت کد

- **استفاده‌ی گسترده از `any`:** حدود ۳۰ مورد `catch (err: any)` و استفاده از `any` در `firebasePush.ts` و `client.ts` وجود دارد که باید به `unknown` همراه با type guard تبدیل شوند.
- **نبود ابزارهای کنترل کیفیت و اختلاف نسخه‌ی Tailwind:** پروژه‌ی `admin-web` اسکریپت‌های `typecheck`، `test` و `lint` ندارد (اسکریپت `build` فقط `tsc && vite build` را اجرا می‌کند) و هیچ تستی برای آن نوشته نشده است. همچنین در پنل ادمین از Tailwind v3 استفاده شده، در حالی که اپ کلاینت روی Tailwind v4 است (دو سیستم طراحی متفاوت).
- **کلیدهای نامناسب در لیست‌های پویا:** استفاده از `key={idx}` در فایل‌های [NotificationsPage.tsx:824](admin-web/src/pages/NotificationsPage.tsx:824) و [VoiceLabPage.tsx:914,1335](admin-web/src/pages/VoiceLabPage.tsx:914).
- **ارتفاع ناپایدار در موبایل:** استفاده از `h-[calc(100vh-7.5rem)]` در [StageEditorPage.tsx:521](admin-web/src/pages/StageEditorPage.tsx:521) که در موبایل باید به `dvh` تغییر یابد.
- **موارد متفرقه‌ی کیفیت کد:** وجود ایموجی در رشته‌های کد (مانند `'تست مستقیم … 🔔'`)، باقی‌ماندن دستورهای `console.*` در ۸ نقطه، و نمایش رشته‌ی راهنمای شامل `localStorage.getItem('fcm_web_token')` در رابط کاربری.
- **فایل‌های بسیار بزرگ:** `VoiceLabPage` (۱۴۶۴ خط)، `NotificationsPage` (۸۴۶ خط)، `AnnouncementsPage` (۸۳۸ خط)، `PromoCodesPage` (۵۸۶ خط) و `StageEditorPage` (۵۸۵ خط).

---

# اولویت پیشنهادی

۱. **فاز C (اپ کلاینت):** افزودن `ErrorBoundary` و بازیابی خطای chunk، بهینه‌سازی Splash و Home، رفع باگ‌های Subscription، اصلاح یادآور لایتنر و Web Push، برطرف‌کردن موارد متوسط، و بررسی رفتار کاربر مهمان.
۲. **فاز D (پنل ادمین):** ایمن‌سازی توکن وب‌سوکت، افزودن debounce و `AbortController`، قرار دادن تأیید برای ارسال همگانی، اعتبارسنجی آپلود تصویر، بازسازی `VoiceLab`، اصلاح `ApiClient` و `AuthContext`، و بهبود کیفیت کد.
