# طراحی فنی: تبدیل متن به گفتار (TTS - Text to Speech)

## سرور (`feature/tts`)
- `TtsConfig` مدل `kokoro-multi-lang-v1_0` را با `defaultSid = 3`، `defaultSpeed = 1.0f` و دایرکتوری کش `audio_cache` پیکربندی می‌کند.
- `TtsRouting` سه اندپوینت `/voices`، `/synthesize` و `/speak` را زیر `/api/v2/tts` و `/api/v1/tts` ثبت می‌کند.
- در `GET /speak`، فایل WAV از دیسک یا بافر حافظه با هدر `Content-Type: audio/wav` و `Cache-Control: public, max-age=86400` ارسال می‌شود.

## کلاینت
- `StageAudioController` در `:sharedUI` مسئول پخش چندسکویی فایل‌های صوتی است و در هر دو فیچر چت و لایتنر/دیکشنری استفاده می‌شود.
