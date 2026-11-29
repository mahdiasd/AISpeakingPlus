# Spec Delta: تبدیل متن به گفتار (TTS - Text to Speech)

## Purpose

تعریف رفتار سرویس تبدیل متن انگلیسی به گفتار با موتور Kokoro TTS، شامل دریافت لیست صداها، سنتز و کش فایل صوتی، پخش مستقیم و کنترل پخش در کلاینت.

## ADDED Requirements

### Requirement: Available TTS Voices Listing
The server SHALL return the list of available Kokoro TTS voices (`TtsVoiceInfo`) on `GET /api/v2/tts/voices` (and legacy `/api/v1/tts/voices`).

#### Scenario: دریافت لیست صداهای TTS
- **WHEN** کلاینت یا پنل ادمین درخواست `GET /api/v2/tts/voices` ارسال کند
- **THEN** سرور لیست صداهای موجود شامل شناسه، نام، جنسیت و لهجه را بازمی‌گرداند

### Requirement: Speech Synthesis and Direct Audio Streaming with Disk Cache
The server SHALL synthesize English text with configurable `voiceId` and `speed` on `POST /api/v2/tts/synthesize` (rejecting blank text with `400 Bad Request`) and stream `audio/wav` with `Cache-Control: public, max-age=86400` on `GET /api/v2/tts/speak`, caching generated audio files in `audio_cache`.

#### Scenario: سنتز متن انگلیسی و دریافت آدرس صوت
- **WHEN** درخواست معتبر `POST /api/v2/tts/synthesize` با متن غیرخالی ارسال شود
- **THEN** سرور فایل صوتی را در `audio_cache` تولید یا از کش بازیابی کرده و `audioUrl`، `durationMs`، `sampleRate`، `voiceId` و `voiceName` را برمی‌گرداند

#### Scenario: ارسال متن خالی برای سنتز صوت
- **WHEN** متن ارسالی در `POST /api/v2/tts/synthesize` یا `GET /api/v2/tts/speak` خالی باشد
- **THEN** سرور درخواست را با کد `400 Bad Request` رد می‌کند

### Requirement: Client Audio Playback Tracking
The client SHALL play synthesized AI message and word audio via `StageAudioController` while tracking `currentlyPlayingUid` and `isModelSpeaking` in `ChatUiState`.

#### Scenario: پخش صوت یک پیام چت هوش مصنوعی
- **WHEN** کاربر دکمه پخش صوت را روی یک پیام AI لمس کند
- **THEN** `StageAudioController` فایل صوتی را پخش کرده و `currentlyPlayingUid` به شناسه آن پیام تنظیم می‌شود
