# 08-speech-to-text Specification

## Purpose

Defines client audio capture, cross-platform microphone permission handling, real-time WebSocket streaming speech-to-text, and HTTP batch transcription.

## Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and use `SttEngine.ON_DEVICE` (local browser Cactus Whistle inference) exclusively on the React web client, with no server WebSocket (`APP`) or browser-native (`BROWSER`) STT options in the web UI.

#### Scenario: Recording attempt without microphone permission
- **WHEN** a user taps the record button without granted microphone permission
- **THEN** the client displays `MicPermissionDialog` and begins recording and streaming once permission is granted

### Requirement: On-Device Browser Speech Recognition and Mandatory Model Download (Web)
The web client SHALL load the self-hosted Cactus WASM runtime (`cactus.js`, `cactus.wasm`) and Whistle weights (`whistle.cact`) from same-origin `/models/stt/` paths, cache them persistently in the browser Cache API after the first download, run inference inside a dedicated Web Worker without blocking the UI thread, and emit `ready`, `partial`, `final`, and `error` events matching the `SttSession` contract.

#### Scenario: Entering chat and first-time model download prompt on record
- **WHEN** a user enters chat and the English speech model is not yet cached locally in the browser Cache API
- **THEN** the stage loads normally and the AI response arrives without blocking on `OnDeviceModelDownloadDialog`
- **AND WHEN** the user clicks the voice record button while Whistle is not yet downloaded/ready
- **THEN** the client displays `OnDeviceModelDownloadDialog` with a download action and a close (`×`) button, and no alternative STT engine option
- **AND WHEN** the user confirms the download
- **THEN** the client downloads the runtime and weights from `/models/stt/`, stores them in the browser Cache API, initializes Cactus WASM (`_cactus_load`), transitions to `ready` without error, and closes the dialog

#### Scenario: Dismissing download dialog and retrying voice recording
- **WHEN** the user clicks the close (`×`) button on `OnDeviceModelDownloadDialog` before downloading Whistle
- **THEN** the dialog closes and the user can continue on the chat screen
- **AND WHEN** the user clicks the voice record button again while Whistle is not yet downloaded/ready
- **THEN** the client displays `OnDeviceModelDownloadDialog` again so the user must download Whistle before recording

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
