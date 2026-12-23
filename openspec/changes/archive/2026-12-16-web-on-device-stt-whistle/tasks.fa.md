# فهرست تسک‌ها (Tasks): تبدیل گفتار به متن محلی وب با Cactus Whistle

## ۱. میزبانی فایل‌ها روی سرور و پروکسی توسعه محلی

- [x] 1.1 دانلود `cactus.js`، `cactus.wasm` (`v4.2.2`) و `whistle.cact` روی سرور `193.93.169.198` در مسیر `/var/www/aispeaking.ir/html/models/stt/` و بررسی صحت هش SHA-256 (`sha256sum -c`).
- [x] 1.2 افزودن بلوک `location /models/stt/` به فایل Nginx (`/etc/nginx/sites-available/aispeaking.ir`) با نوع `application/wasm`، فشرده‌سازی gzip برای JS/WASM، حفظ `Content-Length` دقیق برای `.cact` و کش دائمی؛ ری‌لود Nginx و تست با `curl -I https://staging.aispeaking.ir/models/stt/cactus/v4.2.2/cactus.wasm`.
- [x] 1.3 افزودن مسیر `/models` به `vite.config.ts` در `web/apps/client-app` و اطمینان از پروکسی شدن بدون خطای CORS در محیط لوکال.

## ۲. لایه Domain (`@aispeaking/domain`)

- [x] 2.1 گسترش `SttEngine` در `web/packages/domain/src/models/stt.ts` به `'APP' | 'BROWSER' | 'ON_DEVICE'` (با پیش‌فرض موقت `'ON_DEVICE'` در وب)، افزودن تایپ‌های وضعیت دانلود مدل محلی (`OnDeviceSttDownloadState`) و به‌روزرسانی تست‌های واحد در `@aispeaking/domain`.

## ۳. موتور محلی در Web Worker و ریپازیتوری (`@aispeaking/api`)

- [x] 3.1 پیاده‌سازی `cactusStt.worker.ts` (دانلود با نمایش پیشرفت و ذخیره در Cache API، راه‌اندازی `createCactus({ wasmBinary })`، اجرای `_cactus_load`، پردازش تکه‌های ۱ ثانیه‌ای با `_cactus_stream_transcribe_process` و پایان با `_cactus_stream_transcribe_stop`).
- [x] 3.2 پیاده‌سازی `OnDeviceSttClient` مطابق قرارداد `SttSession` و اتصال آن در `SttRepositoryImpl` همراه با بازگشت خودکار (Fallback) به موتور سروری `APP` در صورت خطا، به همراه تست واحد در `@aispeaking/api`.

## ۴. ضبط صدا، کنترلر و رابط تنظیمات چت (`@aispeaking/feature-chat`)

- [x] 4.1 افزودن کالبک اختیاری `onFloatSamples` به `WebSpeechRecorder.ts` (با حفظ تشخیص سکوت RMS و تایم‌اوت ۵ ثانیه) و تست واحد آن.
- [x] 4.2 به‌روزرسانی `useChatController.ts` و `ChatContract.ts` برای پشتیبانی از `ON_DEVICE` (نمایش درصد دانلود بار اول، ارسال کلمات کلیدی مرحله و Fallback به `APP`) و اضافه کردن گزینه سوم به `ChatSettingsSheet` همراه با پاس شدن تست‌های `@aispeaking/feature-chat`.
- [x] 4.3 افزودن متد `isOnDeviceSttCached()` به `OnDeviceSttClient` و ساخت دیالوگ `OnDeviceModelDownloadDialog` (متن ساده و غیرفنی فارسی، ردیف زبان انگلیسی با حجم `~۱۸ مگابایت` و نشانگر دایره‌ای پیشرفت در سمت راست، نوار پیشرفت خطی و دکمه استفاده از سرور) برای نمایش در ورود به چت هنگام نبودِ کش محلی.

## ۵. اعتبارسنجی نهایی و دیپلوی روی استیجینگ

- [x] 5.1 اجرای کامل `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` بدون خطا.
- [x] 5.2 دیپلوی خروجی وب روی `staging.aispeaking.ir/app/` و تست کامل با Playwright در دسکتاپ (`1280x900`) و موبایل (`390x844`) در هر دو تم تاریک و روشن (صفر خطای کنسول، کش شدن مدل در Cache API و تست جابه‌جایی بین هر سه موتور STT).
