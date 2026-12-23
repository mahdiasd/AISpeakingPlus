# پروپوزال: پیاده‌سازی تبدیل گفتار به متن روی دستگاه (On-Device STT) با Cactus Whistle

## چرا این تغییر انجام می‌شود؟
در نسخه وب React (`web/apps/client-app` و `@aispeaking/feature-chat`)، موتور پیش‌فرض تبدیل گفتار به متن هم‌اکنون `SttEngine.APP` است که صدا را از طریق WebSocket (`WS /api/v2/stt/live`) به سرور `sherpa-onnx` می‌فرستد؛ این سرویس روی سرور ظرفیت هم‌زمان محدودی دارد (`maxConcurrentStreams` به‌طور پیش‌فرض ۲ نشست). از طرفی موتور داخلی مرورگر (`SttEngine.BROWSER`) در مرورگرهای iOS کار نمی‌کند و به سرورهای ابری گوگل/اپل وابسته است که برای کاربران داخل ایران گاهی ناپایدار یا کند است.

اجرای تبدیل گفتار به متن **مستقیماً روی دستگاه کاربر** با استفاده از موتور **Cactus (`v4.2.2` WASM)** و مدل **Whistle (`whistle.cact`، مجموعاً ~۱۸٫۴ مگابایت)** که روی سرور خودمان (در حال حاضر فقط `staging.aispeaking.ir`؛ آدرس `production` در زمان انتشار نهایی اضافه خواهد شد) میزبانی می‌شود، گلوگاه هم‌زمانی سرور را برطرف می‌کند، تأخیر را پایین می‌آورد، روی Safari iOS بدون نیاز به هدرهای `COOP/COEP` اجرا می‌شود و امکان تست واقعی دقت Whistle را در کنار گزینه‌های `APP` و `BROWSER` فراهم می‌کند.

## چه چیزهایی تغییر می‌کند؟
- **سرور و زیرساخت (Nginx و فایل‌های استاتیک):**
  - میزبانی فایل‌های رسمی و دارای لایسنس Apache 2.0 (`cactus.js`، `cactus.wasm` از نسخه `v4.2.2` و `whistle.cact`) روی سرور خودمان در مسیر `/models/stt/` با MIME Type صحیح (`application/wasm`)، فشرده‌سازی gzip برای JS/WASM، حفظ `Content-Length` دقیق برای نمایش درصد دانلود و کش دائمی مرورگر.
  - افزودن مسیر پروکسی `/models` در `web/apps/client-app/vite.config.ts` برای تست راحت در محیط توسعه محلی.
- **لایه Domain (`@aispeaking/domain`):**
  - گسترش `SttEngine` در `web/packages/domain/src/models/stt.ts` به سه حالت `'APP' | 'BROWSER' | 'ON_DEVICE'` (با انتخاب موقت `'ON_DEVICE'` به‌عنوان پیش‌فرض در وب هنگام نبود تنظیم ذخیره‌شده قبلی، در حالی که `APP` و `BROWSER` همچنان قابل انتخاب باقی می‌مانند).
  - افزودن مدل وضعیت دانلود مدل محلی (`OnDeviceSttState`) برای نمایش پیشرفت دانلود یک‌باره در رابط کاربری.
- **لایه API Client و موتور محلی (`@aispeaking/api`):**
  - پیاده‌سازی یک **Web Worker** اختصاصی (`cactusStt.worker.ts`) و کلاینت `OnDeviceSttClient` منطبق با قرارداد فعلی `SttSession` و `SttStreamEvent` (`ready`، `partial`، `final`، `error`، `disconnected`).
  - ذخیره دائمی فایل‌های `cactus.js`، `cactus.wasm` و `whistle.cact` در **Cache API** مرورگر تا دانلود ~۱۸٫۴ مگابایتی فقط یک بار انجام شود.
  - اتصال `SttRepositoryImpl` به موتور `ON_DEVICE` همراه با بازگشت خودکار (Fallback) به موتور سروری `APP` در صورت بروز خطا در بارگذاری WASM یا کش.
- **پکیج چت (`@aispeaking/feature-chat`):**
  - به‌روزرسانی `WebSpeechRecorder.ts` برای ارسال مستقیم نمونه‌های صوتی `Float32Array` (۱۶ کیلوهرتز مونو) به موتور محلی بدون تبدیل اضافی به PCM16 و بالعکس، با حفظ تشخیص سکوت خودکار (VAD) ۵ ثانیه‌ای.
  - به‌روزرسانی `useChatController.ts` و `ChatSettingsSheet` برای نمایش گزینه سوم (`مدل آفلاین دستگاه (Whistle)` در کنار `سرویس هوشمند سرور` و `مرورگر`)، نمایش دیالوگ اختصاصی دانلود (`OnDeviceModelDownloadDialog`) هنگام ورود به چت در صورتی که بسته زبان انگلیسی هنوز روی دستگاه کش نشده باشد (با متن ساده و غیرفنی، نشانگر دایره‌ای سمت راست + نوار پیشرفت خطی و دکمه جایگزین استفاده از سرور)، و ارسال کلمات کلیدی مرحله به Whistle.

## قابلیت‌های تحت تأثیر
- **قابلیت جدید:** ندارد (موتور جدید به قابلیت موجود اضافه می‌شود).
- **قابلیت تغییریافته (`08-speech-to-text`):** افزودن موتور `ON_DEVICE` (Cactus Whistle WASM) در کنار `APP` و `BROWSER`، پیش‌فرض موقت کردن آن در وب، میزبانی روی سرور خودمان (`/models/stt/`) + کش Cache API، اجرای غیرمسدودکننده در Web Worker و Fallback خودکار به `APP`.

## دامنه اثرگذاری
- **سرور Nginx:** افزودن بلوک `location /models/stt/` و قرار دادن ~۱۸٫۴ مگابایت فایل استاتیک در `/var/www/aispeaking.ir/html/models/stt/` (بدون تغییر در کد بک‌اند Ktor).
- **پکیج‌های وب:** `domain`، `api-client`، `features/chat` و `apps/client-app`.
- **اندروید / KMP:** بدون تغییر در این مرحله.
