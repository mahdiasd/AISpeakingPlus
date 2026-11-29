# Proposal: Speech to Text (STT)

## Why

Multiplatform audio capture, microphone permission handling, real-time WebSocket streaming STT, and HTTP batch transcription powered by Sherpa-ONNX are implemented across client and server and need a formal OpenSpec baseline.

## What Changes

- **Client Mic Permission & Engine Selection**: Checks microphone permission (`MicPermissionDialog`, `isMicPermissionGranted`, `isMicPermissionPermanentlyDenied`), supports `SttEngine.APP` or browser STT, and streams audio via `StreamSpeechToTextUseCase`, `SendAudioChunkUseCase`, and `SendStopSttUseCase`.
- **WebSocket Streaming STT (`/api/v2/stt/live`, `/api/admin/stt/live`, `/api/v1/stt`)**: Accepts mono 16kHz PCM16 binary frames, enforces `STT_MAX_STREAMS` concurrency (default 6), and emits JSON `SttMessage` frames (`ready`, `partial`, `final`, `error` such as `server_busy`).
- **HTTP Audio Transcription (`/api/v2/stt/transcribe`)**: Transcribes uploaded audio or raw 16kHz PCM/WAV payloads and returns `SttTranscribeResponse`.

## Capabilities

### New Capabilities
- `06-speech-to-text`: Microphone permission/engine selection, real-time WebSocket STT streaming, and HTTP audio transcription.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `sharedUI/.../audio/StageAudioController`, `feature/chat/ChatViewModel.kt`, `MicPermissionDialog.kt`, `domain/usecase/stt/*`
- **Server**: `server/.../feature/stt/` (`SttRouting.kt`, `SttService.kt`, `SttConfig.kt`, `SttStreamSession.kt`, `SttMessage.kt`)
