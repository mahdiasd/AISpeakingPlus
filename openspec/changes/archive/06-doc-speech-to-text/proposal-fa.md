# پروپوزال: مستندسازی تبدیل گفتار به متن (STT - Speech to Text)

## چرا (Why)

قابلیت ضبط صدای کاربر در پلتفرم‌های مختلف، مدیریت دسترسی میکروفون، و تبدیل گفتار انگلیسی به متن هم به‌صورت استریم لحظه‌ای روی WebSocket و هم به‌صورت درخواست HTTP با موتور Sherpa-ONNX در کلاینت و سرور پیاده‌سازی شده است و باید در OpenSpec مستند شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **مدیریت دسترسی میکروفون و موتور STT در کلاینت**: بررسی و درخواست مجوز میکروفون (`MicPermissionDialog`, `isMicPermissionGranted`, `isMicPermissionPermanentlyDenied`)، انتخاب موتور (`SttEngine.APP` یا مرورگر در وب) و ارسال چانک‌های صوتی از طریق `StreamSpeechToTextUseCase`، `SendAudioChunkUseCase` و `SendStopSttUseCase`.
- **استریم WebSocket لحظه‌ای (`/api/v2/stt/live`، `/api/admin/stt/live`، `/api/v1/stt`)**: دریافت فریم‌های باینری PCM16 مونو با نرخ ۱۶ کیلوهرتز، محدودیت همزمانی نشست‌ها (`STT_MAX_STREAMS` با پیش‌فرض ۶ نشست) و ارسال پیام‌های JSON (`ready`، `partial`، `final`، `error` مانند `server_busy`).
- **تبدیل HTTP فایل صوتی (`/api/v2/stt/transcribe`)**: دریافت فایل صوتی یا PCM/WAV 16kHz و بازگرداندن متن پیاده‌سازی‌شده و مدت‌زمان در `SttTranscribeResponse`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `speech-to-text`: ضبط صدا و مدیریت مجوز میکروفون در کلاینت، استریم لحظه‌ای WebSocket و تبدیل HTTP گفتار انگلیسی به متن با Sherpa-ONNX.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `sharedUI/.../audio/StageAudioController`, `feature/chat/ChatViewModel.kt`, `MicPermissionDialog.kt`, `domain/usecase/stt/*`, `feature/chat/src/commonTest/.../ChatViewModelSttTest.kt`
- **سرور**: `server/.../feature/stt/` (`SttRouting.kt`, `SttService.kt`, `SttConfig.kt`, `SttStreamSession.kt`, `StreamConcurrencyLimiter.kt`, `SttMessage.kt`)
