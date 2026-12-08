# مشخصات رفتاری: تبدیل متن به گفتار (TTS - Text to Speech)

## هدف (Purpose)

تعریف رفتار سرویس تبدیل متن انگلیسی به گفتار با موتور Kokoro TTS، شامل دریافت لیست صداها، سنتز و کش فایل صوتی، پخش مستقیم و کنترل پخش در کلاینت.

## نیازمندی‌ها (Requirements)

### نیازمندی ۱: دریافت لیست صداهای TTS
سرور **باید** لیست صداهای قابل انتخاب Kokoro TTS را در ساختار `TtsVoiceInfo` روی `GET /api/v2/tts/voices` (و مسیر سازگار `/api/v1/tts/voices`) برگرداند.

#### سناریو: دریافت لیست صداهای TTS
- **هنگامی که** کلاینت یا پنل ادمین درخواست `GET /api/v2/tts/voices` ارسال کند
- **آن‌گاه** سرور لیست صداهای موجود شامل شناسه، نام، جنسیت و لهجه را بازمی‌گرداند

### نیازمندی ۲: سنتز گفتار و استریم مستقیم با کش دیسک
سرور **باید** متن انگلیسی را با `voiceId` و `speed` قابل تنظیم در `POST /api/v2/tts/synthesize` سنتز کند (و متن خالی را با `400 Bad Request` رد نماید) و در `GET /api/v2/tts/speak` فایل `audio/wav` را با هدر `Cache-Control: public, max-age=86400` استریم کرده و فایل‌های تولیدشده را در `audio_cache` ذخیره نماید.

#### سناریو: سنتز متن انگلیسی و دریافت آدرس صوت
- **هنگامی که** درخواست معتبر `POST /api/v2/tts/synthesize` با متن غیرخالی ارسال شود
- **آن‌گاه** سرور فایل صوتی را در `audio_cache` تولید یا از کش بازیابی کرده و `audioUrl`، `durationMs`، `sampleRate`، `voiceId` و `voiceName` را برمی‌گرداند

#### سناریو: ارسال متن خالی برای سنتز صوت
- **هنگامی که** متن ارسالی در `POST /api/v2/tts/synthesize` یا `GET /api/v2/tts/speak` خالی باشد
- **آن‌گاه** سرور درخواست را با کد `400 Bad Request` رد می‌کند

### نیازمندی ۳: ردیابی پخش صوت در کلاینت
کلاینت **باید** صوت پیام‌های هوش مصنوعی و کلمات را از طریق `StageAudioController` پخش کند و هم‌زمان `currentlyPlayingUid` و `isModelSpeaking` را در `ChatUiState` ردیابی نماید.

#### سناریو: پخش صوت یک پیام چت هوش مصنوعی
- **هنگامی که** کاربر دکمه پخش صوت را روی یک پیام AI لمس کند
- **آن‌گاه** `StageAudioController` فایل صوتی را پخش کرده و `currentlyPlayingUid` به شناسه آن پیام تنظیم می‌شود

### نیازمندی ۴: مسیریابی TTS با کومبوهای جنسیتی 9Router و بازگشت خودکار به Kokoro
هنگامی که `EDGE_TTS_ENABLED=true` باشد (پیش‌فرض در `server/docker-compose.yml` متصل به `9Router` در `http://host.docker.internal:20128` همراه با `EDGE_TTS_API_KEY`)، سرویس `TtsService` **باید** ابتدا از طریق اندپوینت سازگار با OpenAI (`POST /v1/audio/speech`) با مدل `EDGE_TTS_MALE_MODEL` (`tts-male`) برای صداهای مرد و `EDGE_TTS_FEMALE_MODEL` (`tts-female`) برای صداهای زن سنتز را انجام داده و فایل `edge_<md5>.wav` (کلید کش شامل متن، نام کومبو/مدل، صدا و سرعت) را در `audio_cache` ذخیره کند؛ و در صورت خطا یا تایم‌اوت `9Router`، به‌صورت خودکار به Kokoro-82M برگردد.

#### سناریو: موفقیت کومبوی جنسیتی 9Router به‌عنوان موتور اصلی
- **هنگامی که** `EDGE_TTS_ENABLED=true` باشد و `TtsService.synthesize()` با یک `voiceId` مرد یا زن فراخوانی شود
- **آن‌گاه** `TtsService` مقدار `model: "tts-male"` (برای مرد) یا `model: "tts-female"` (برای زن) را به `/v1/audio/speech` در `9Router` ارسال کرده، فایل `edge_<md5>.wav` را کش می‌کند و بدون فراخوانی Kokoro-82M برمی‌گرداند

#### سناریو: خطای 9Router و بازگشت خودکار به Kokoro
- **هنگامی که** `EDGE_TTS_ENABLED=true` باشد ولی `9Router` یا تمام سرویس‌های موجود در کومبو با خطا مواجه شوند یا از `EDGE_TTS_TIMEOUT_MS` عبور کنند
- **آن‌گاه** `TtsService` هشدار ثبت کرده و به‌صورت شفاف صوت را با موتور Kokoro-82M (یا fallback پلتفرم) تولید می‌کند

### نیازمندی ۵: مدیریت پرووایدرهای TTS و کومبوها در 9Router (اتصال Gradium و افزودن مدل جدید)
روی سرور استیجینگ، `9Router` (داشبورد: `https://staging.aispeaking.ir/9router/`، آدرس داخلی: `http://127.0.0.1:20128`) دو کومبوی مجزای **`tts-male`** و **`tts-female`** را (با `kind = NULL` برای نمایش در **Combo & Vision Adapter**) میزبانی می‌کند که در ابتدا به پرووایدر `selfhosted-tts` («Gradium TTS») از طریق آداپتور `gradium-tts-proxy` (سرویس `pm2` روی `127.0.0.1:5055` ← `https://api.gradium.ai/api/speech/tts` از مسیر پروکسی `xray` در `127.0.0.1:10809`) متصل هستند.

#### راهنمای افزودن API یا صدای جدید بدون نیاز به تغییر کد بک‌اند
1. **اگر سرویس در 9Router به‌صورت آماده پشتیبانی می‌شود:** در داشبورد `9Router` به مسیر `Media Providers → Text To Speech` بروید و API Key خود را ثبت کنید.
2. **اگر سرویس REST اختصاصی دارد (مثل Gradium):** یک آداپتور سبک سازگار با `/v1/audio/speech` روی `127.0.0.1:<port>` (با `pm2`) بالا بیاورید و در بخش **Self-hosted TTS** (`selfhosted-tts`) آدرس `http://127.0.0.1:<port>` و کلید API را ثبت کنید.
3. **افزودن به کومبوهای زن و مرد:** در بخش **Combo & Vision Adapter** (`/9router/dashboard/combos`):
   - شناسه صدای مرد سرویس جدید (مثلاً `selfhosted-tts/<model>/<male_voice_id>`) را به **`tts-male`** اضافه کنید (مثلاً صدای Owen در Gradium: `3ZFJotntJMBwFIHQ`).
   - شناسه صدای زن سرویس جدید (مثلاً `selfhosted-tts/<model>/<female_voice_id>`) را به **`tts-female`** اضافه کنید (مثلاً صدای Laurel در Gradium: `4E45q0XDPBKgotfA`).
   - ترتیب مدل‌ها در هر کومبو اولویت را تعیین می‌کند؛ در صورت خطا یا محدودیت سهمیه (Rate Limit)، `9Router` به‌طور خودکار سراغ مدل بعدی در کومبو می‌رود و در صورت شکست کل کومبو، بک‌اند به **Kokoro-82M** برمی‌گردد.
