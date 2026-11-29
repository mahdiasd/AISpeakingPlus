# Spec Delta: تبدیل گفتار به متن (STT - Speech to Text)

## Purpose

تعریف رفتار ضبط صدا، مدیریت دسترسی میکروفون در پلتفرم‌های مختلف و تبدیل گفتار انگلیسی به متن از طریق استریم لحظه‌ای WebSocket و اندپوینت HTTP در سرور.

## ADDED Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and support selecting between `SttEngine.APP` (server WebSocket) and browser-native STT where supported.

#### Scenario: تلاش برای ضبط صدا بدون مجوز میکروفون
- **WHEN** کاربر دکمه ضبط صدا را بزند در حالی که مجوز میکروفون صادر نشده است
- **THEN** سیستم `MicPermissionDialog` را نمایش داده و پس از اعطای مجوز، ضبط و استریم صدا را آغاز می‌کند

### Requirement: Real-Time WebSocket Streaming STT
The server SHALL accept mono 16kHz PCM16 binary audio frames on `WS /api/v2/stt/live` (and legacy `/api/v1/stt`), emit `SttMessage.ReadyMessage` upon connection, enforce `maxConcurrentStreams` (`server_busy` error when full), and stream `PartialTranscript` and `FinalTranscript` JSON messages.

#### Scenario: استریم موفق صدا روی WebSocket
- **WHEN** کلاینت به `/api/v2/stt/live` متصل شود و فریم‌های باینری صوتی ارسال کند
- **THEN** سرور پیام `ready` را ارسال کرده، در حین صحبت `partial` و پس از تشخیص پایان جمله `final` را بازمی‌گرداند

#### Scenario: تکمیل ظرفیت پردازش همزمان سرور
- **WHEN** تعداد نشست‌های فعال از `maxConcurrentStreams` عبور کرده باشد و کلاینت فریم صوتی ارسال کند
- **THEN** سرور پیام خطا با محتوای `server_busy` برمی‌گرداند

### Requirement: HTTP Batch Audio Transcription
The server SHALL transcribe uploaded audio or raw 16kHz PCM/WAV payloads on `POST /api/v2/stt/transcribe` and return `SttTranscribeResponse` (`text`, `durationMs`).

#### Scenario: تبدیل فایل صوتی از طریق HTTP
- **WHEN** کلاینت یک فایل صوتی معتبر را به `POST /api/v2/stt/transcribe` ارسال کند
- **THEN** سرور متن استخراج‌شده و مدت‌زمان صوت را برمی‌گرداند
