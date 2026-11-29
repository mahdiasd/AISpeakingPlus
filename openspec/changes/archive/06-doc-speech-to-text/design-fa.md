# طراحی فنی: تبدیل گفتار به متن (STT - Speech to Text)

## کلاینت
- پل سخت‌افزاری صدا (`StageAudioController`) در ماژول `:sharedUI` میزبانی می‌شود و در `feature/chat` از طریق UseCaseهای `StreamSpeechToTextUseCase`، `SendAudioChunkUseCase`، `SendStopSttUseCase` و `CloseSttSessionUseCase` استفاده می‌گردد.
- `ChatViewModel` وضعیت اتصال (`SttConnectionStatus`) و خطای STT (`sttError`) را مدیریت می‌کند.

## سرور (`feature/stt`)
- `SttConfig` مدل `sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17` (یا مدل‌های جایگزین Zipformer) را با نرخ نمونه‌برداری `16000 Hz` و پیش‌فرض `maxConcurrentStreams = 6` پیکربندی می‌کند.
- `SttRouting` اندپوینت‌های `WS /api/v2/stt/live`، `POST /api/v2/stt/transcribe`، مسیرهای ادمین `/api/admin/stt/*` و مسیر سازگار `/api/v1/stt` را ثبت می‌کند.
- پیام‌های پروتکل WebSocket در `SttMessage` با `classDiscriminator = "type"` شامل `ready`، `partial`، `final` و `error` هستند.
