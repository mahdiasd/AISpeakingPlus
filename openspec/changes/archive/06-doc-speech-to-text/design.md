# Design: Speech to Text (STT)

## Client
- `StageAudioController` in `:sharedUI` bridges platform audio capture; `feature/chat` invokes `StreamSpeechToTextUseCase`, `SendAudioChunkUseCase`, `SendStopSttUseCase`, and `CloseSttSessionUseCase`.
- `ChatViewModel` tracks `SttConnectionStatus` and `sttError`.

## Server (`feature/stt`)
- `SttConfig` configures `sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17` (or Zipformer fallbacks) at `16000 Hz` with `maxConcurrentStreams = 6`.
- `SttRouting` registers `WS /api/v2/stt/live`, `POST /api/v2/stt/transcribe`, `/api/admin/stt/*`, and legacy `/api/v1/stt`.
- `SttMessage` uses `classDiscriminator = "type"` for `ready`, `partial`, `final`, and `error`.
