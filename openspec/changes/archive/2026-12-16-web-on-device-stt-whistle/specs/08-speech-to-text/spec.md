# Spec Delta: 08-speech-to-text

## MODIFIED Requirements

### Requirement: Client Microphone Permission and Engine Selection
The client SHALL verify microphone permission before voice recording (displaying `MicPermissionDialog` when needed or permanently denied) and use `SttEngine.ON_DEVICE` (local browser Cactus Whistle inference) exclusively on the React web client, removing server WebSocket (`APP`) and browser-native (`BROWSER`) STT options from the web UI.

#### Scenario: Recording attempt without microphone permission
- **WHEN** a user taps the record button without granted microphone permission
- **THEN** the client displays `MicPermissionDialog` and begins recording and streaming once permission is granted

#### Scenario: Selecting STT engine in web chat settings
- **WHEN** a user opens chat settings on the React web client
- **THEN** only `ON_DEVICE` (Cactus Whistle) is shown with its download/connection status, with no `APP` or `BROWSER` options

## ADDED Requirements

### Requirement: On-Device Browser Speech Recognition and Self-Hosted Model Delivery
The web client SHALL load the self-hosted Cactus WASM runtime (`cactus.js`, `cactus.wasm`) and Whistle weights (`whistle.cact`) from same-origin `/models/stt/` paths, cache them persistently in the browser Cache API after the first download, run inference inside a dedicated Web Worker without blocking the UI thread, and emit `ready`, `partial`, `final`, and `error` events matching the `SttSession` contract.

#### Scenario: First-time model download prompt and persistent caching
- **WHEN** a user enters chat and the English speech model is not yet cached locally in the browser Cache API
- **THEN** the client does not download silently in the background; instead it displays `OnDeviceModelDownloadDialog` with simple non-technical Persian explanation, a language row showing size (`~18.4 MB`) and a download button that morphs into a circular progress indicator, plus a close (`×`) button, with no alternative STT engine option
- **AND WHEN** the user confirms the download
- **THEN** the client downloads the runtime and weights from `/models/stt/` while updating the circular progress indicator, stores them in the browser Cache API, initializes the Cactus WASM runtime (`_cactus_load`), transitions to `ready` without error, closes the dialog, and subsequent sessions load immediately from local cache without showing the download dialog

#### Scenario: Dismissing download dialog and retrying voice recording
- **WHEN** the user clicks the close (`×`) button on `OnDeviceModelDownloadDialog` before downloading Whistle
- **THEN** the dialog closes and the user can continue using the chat screen (stage loads normally without navigating back)
- **AND WHEN** the user clicks the voice record button while Whistle is not yet downloaded/ready
- **THEN** the client does not start recording and instead displays `OnDeviceModelDownloadDialog` again so the user must download Whistle before recording

#### Scenario: Live on-device streaming transcription
- **WHEN** the user speaks while `ON_DEVICE` is active
- **THEN** 16 kHz mono float audio chunks are processed in the Web Worker (gated by RMS voice activity detection), emitting `partial` updates as speech progresses and `final` when recording stops
