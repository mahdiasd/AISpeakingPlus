# 08-speech-to-text Specification

## Purpose

Defines client audio capture, cross-platform microphone permission handling, real-time WebSocket streaming speech-to-text, and HTTP batch transcription.

## Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and use `SttEngine.ON_DEVICE` (local browser Cactus Whistle inference) exclusively on the React web client, with no server WebSocket (`APP`) or browser-native (`BROWSER`) STT options in the web UI.

#### Scenario: Recording attempt without microphone permission
- **WHEN** a user taps the record button without granted microphone permission
- **THEN** the client displays `MicPermissionDialog` and begins recording and streaming once permission is granted

#### Scenario: Selecting STT engine in web chat settings
- **WHEN** a user opens chat settings on the React web client
- **THEN** only `ON_DEVICE` (Cactus Whistle) is shown with its download/connection status, with no `APP` or `BROWSER` options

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

#### Scenario: Live on-device streaming transcription
- **WHEN** the user speaks while `ON_DEVICE` is active
- **THEN** 16 kHz mono float audio chunks are processed in the Web Worker (gated by RMS voice activity detection), emitting `partial` updates as speech progresses and `final` when recording stops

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

### Requirement: React Web Dockless Floating Footer and Input Mode Switching
`ChatBottomBar` SHALL render a containerless floating footer that slides down and hides while `isModelSpeaking && !isGuideActive`. In `VOICE` mode, idle and preparing states SHALL cluster `AppleHintButton` (left), the center mic control, and `KEYBOARD`/`SEND` (right) within `~280px`, expanding smoothly to the outer edges during active recording or `TEXT` mode.

#### Scenario: Switching between VOICE and TEXT input modes
- **WHEN** the user taps the keyboard button in `VOICE` mode or taps `"ویرایش متن"` on `CompactTranscriptCapsule`
- **THEN** any active recording stops, side buttons slide smoothly to the outer edges, and `AppleCompactInputField` (`"Type in English…"`) expands in the center with `SEND` (when non-blank) or `VOICE` (when empty) on the right

#### Scenario: Sending text via Enter key without Shift
- **WHEN** the user presses `Enter` (without `Shift`) inside `AppleCompactInputField` while `text` is non-blank and interactive
- **THEN** the message is sent immediately, whereas `Shift+Enter` inserts a newline

### Requirement: React Web Recording Visual States and Live Transcript Capsule
During `VOICE` recording, the center button SHALL transition from idle (`68px` glass circle) to `AppleRecordingPreparingButton` (`"در حال آماده‌سازی…"` amber/peach border) until audio capture stabilizes, and then to the 13-bar `AppleRecordingActiveWaveformButton` with a dynamic bottom blue ambient aura; non-blank `messageText` SHALL render in `CompactTranscriptCapsule` above the dock.

#### Scenario: Displaying live transcription with Edit and Clear actions
- **WHEN** on-device Whistle STT emits partial or final English text while in `VOICE` mode
- **THEN** `CompactTranscriptCapsule` displays `"رونویسی همزمان صدا"` with a green indicator dot, `"ویرایش متن"`, `"پاک کردن"`, the plain English transcript (no quotation marks), and a pulsing cyan vertical cursor

#### Scenario: Clearing recorded transcript
- **WHEN** the user taps `"پاک کردن"` inside `CompactTranscriptCapsule`
- **THEN** any active recording stops and `messageText` is cleared to an empty string

### Requirement: React Web Microphone Permission Flow Including iOS WebKit
Before starting recording, the client SHALL verify microphone permission without blocking screen entry. If permission is not granted, it SHALL show `MicPermissionDialog` explaining why and how to allow access, and SHALL trigger `navigator.mediaDevices.getUserMedia({ audio: true })` synchronously within the user tap on iOS Safari/Chrome WebKit without relying on unsupported `navigator.permissions.query`.

#### Scenario: Requesting and recovering from denied microphone permission
- **WHEN** the user taps `"اجازه دادن"` in `MicPermissionDialog` and the browser denies permission or throws `NotAllowedError`
- **THEN** the dialog transitions to its permanently-denied Coral troubleshooting state (`"دسترسی مسدود شده است"`) with a `"تلاش مجدد"` button

### Requirement: React Web 5-Second Silence Auto-Pause
The client SHALL monitor RMS voice activity (`> 0.003`) and on-device STT transcript activity to automatically stop recording after 5 seconds of continuous silence, keeping any recognized `messageText` ready for review or sending.

#### Scenario: Auto-pausing recording after 5 seconds of silence
- **WHEN** recording is active and neither RMS voice activity nor STT transcript updates occur for 5000 ms
- **THEN** the client stops audio capture and keeps any recognized `messageText` ready for review or sending
