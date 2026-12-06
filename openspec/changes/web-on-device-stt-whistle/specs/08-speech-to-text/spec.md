# Spec Delta: 08-speech-to-text

## MODIFIED Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and support selecting between `SttEngine.ON_DEVICE` (local browser Cactus Whistle inference), `SttEngine.APP` (server WebSocket), and `SttEngine.BROWSER` (browser-native STT where supported). On the React web client, `SttEngine.ON_DEVICE` SHALL be the default engine when no prior user selection is persisted, while `APP` and `BROWSER` remain selectable in chat settings.

#### Scenario: Recording attempt without microphone permission
- **WHEN** a user taps the record button without granted microphone permission
- **THEN** the client displays `MicPermissionDialog` and begins recording and streaming once permission is granted

#### Scenario: Selecting STT engine in web chat settings
- **WHEN** a user opens chat settings and switches between `ON_DEVICE`, `APP`, and `BROWSER`
- **THEN** the selection is persisted locally and subsequent voice turns use the selected engine

## ADDED Requirements

### Requirement: On-Device Browser Speech Recognition and Self-Hosted Model Delivery
The web client SHALL load the self-hosted Cactus WASM runtime (`cactus.js`, `cactus.wasm`) and Whistle weights (`whistle.cact`) from same-origin `/models/stt/` paths, cache them persistently in the browser Cache API after the first download, run inference inside a dedicated Web Worker without blocking the UI thread, and emit `ready`, `partial`, `final`, and `error` events matching the `SttSession` contract.

#### Scenario: First-time model download prompt and persistent caching
- **WHEN** a user enters chat with `ON_DEVICE` selected and the English speech model is not yet cached locally in the browser Cache API
- **THEN** the client does not download silently in the background; instead it displays `OnDeviceModelDownloadDialog` with simple non-technical Persian explanation, a language row showing size (`~18 MB`) and a right-aligned circular progress indicator alongside a linear progress bar, plus actions to start the download or switch to server STT (`APP`)
- **AND WHEN** the user confirms the download
- **THEN** the client downloads the runtime and weights from `/models/stt/` while updating both the circular and linear progress indicators, stores them in the browser Cache API, and subsequent sessions load immediately from local cache without showing the download dialog

#### Scenario: Live on-device streaming transcription
- **WHEN** the user speaks while `ON_DEVICE` is active
- **THEN** 16 kHz mono float audio chunks are processed in the Web Worker (gated by RMS voice activity detection), emitting `partial` updates as speech progresses and `final` when recording stops

#### Scenario: Automatic fallback on on-device initialization failure
- **WHEN** Cache API, WebAssembly instantiation, or model loading fails on the user's device
- **THEN** the client falls back cleanly to `SttEngine.APP` (server WebSocket) without blocking the user from speaking
