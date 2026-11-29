# پروپوزال: مستندسازی تبدیل متن به گفتار (TTS - Text to Speech)

## چرا (Why)

سرویس تولید گفتار انگلیسی با موتور آفلاین Kokoro-82M، انتخاب صدا (Voice)، کش فایل‌های صوتی روی دیسک و پخش صوت در پیام‌های چت و واژگان دیکشنری در کلاینت و سرور پیاده‌سازی شده است و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **لیست صداهای قابل انتخاب (`GET /api/v2/tts/voices`)**: ارائه لیست صداهای Kokoro شامل شناسه (`voiceId`)، جنسیت و لهجه (`TtsVoiceInfo`).
- **تولید و کش صوت (`POST /api/v2/tts/synthesize` و `GET /api/v2/tts/speak`)**: سنتز متن انگلیسی با پارامترهای `voiceId` و `speed`، ذخیره فایل WAV در `audio_cache`، بازگرداندن لینک و مدت‌زمان (`SynthesizeResponse`) در `POST /synthesize` و استریم مستقیم فایل صوتی با هدر `Cache-Control: public, max-age=86400` در `GET /speak` (همراه با مسیرهای `/api/v1/tts/*`).
- **پخش صوت در کلاینت (`StageAudioController` و `AiChatItem`)**: پخش و توقف صوت پیام‌های هوش مصنوعی و ردیابی پیام در حال پخش (`currentlyPlayingUid` و `isModelSpeaking`).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `text-to-speech`: لیست صداهای Kokoro، سنتز متن انگلیسی به صوت WAV با کش دیسک، استریم مستقیم و پخش در کلاینت.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `sharedUI/.../audio/StageAudioController`, `feature/chat/` (`ChatViewModel`, `AiChatItem`)
- **سرور**: `server/.../feature/tts/` (`TtsRouting.kt`, `TtsService.kt`, `TtsConfig.kt`, `TtsModels.kt`, `WavUtils.kt`)
