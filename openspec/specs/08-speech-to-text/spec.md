# 08-speech-to-text Specification

## Purpose

Defines client audio capture, cross-platform microphone permission handling, real-time WebSocket streaming speech-to-text, and HTTP batch transcription.

## Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and support selecting between `SttEngine.APP` (server WebSocket) and browser-native STT where supported.

#### Scenario: Recording attempt without microphone permission
- **WHEN** a user taps the record button without granted microphone permission
- **THEN** the client displays `MicPermissionDialog` and begins recording and streaming once permission is granted

### Requirement: Real-Time WebSocket Streaming STT
The server SHALL accept mono 16kHz PCM16 binary audio frames on `WS /api/v2/stt/live` (and legacy `/api/v1/stt`), emit `SttMessage.ReadyMessage` upon connection, enforce `maxConcurrentStreams` (`server_busy` error when full), and stream `PartialTranscript` and `FinalTranscript` JSON messages.

#### Scenario: Successful live WebSocket audio streaming
- **WHEN** a client connects to `/api/v2/stt/live` and streams binary PCM16 frames
- **THEN** the server emits `ready`, streams `partial` updates while speaking, and emits `final` upon utterance endpoint detection

#### Scenario: Concurrent stream capacity reached
- **WHEN** active sessions reach `maxConcurrentStreams` and a client sends audio frames
- **THEN** the server responds with an `error` message containing `server_busy`

### Requirement: HTTP Batch Audio Transcription
The server SHALL transcribe uploaded audio or raw 16kHz PCM/WAV payloads on `POST /api/v2/stt/transcribe` and return `SttTranscribeResponse` (`text`, `durationMs`).

#### Scenario: Transcribing an audio file over HTTP
- **WHEN** a client uploads a valid audio payload to `POST /api/v2/stt/transcribe`
- **THEN** the server returns the transcribed text and audio duration
