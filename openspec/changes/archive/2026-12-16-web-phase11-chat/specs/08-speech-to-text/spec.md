# Spec Delta: 08-speech-to-text (React Web Speech-to-Text & Dockless Voice Footer)

## ADDED Requirements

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
- **WHEN** STT emits partial or final English text while in `VOICE` mode
- **THEN** `CompactTranscriptCapsule` displays `"رونویسی همزمان صدا"` with a green indicator dot, `"ویرایش متن"`, `"پاک کردن"`, the plain English transcript (no quotation marks), and a pulsing cyan vertical cursor

#### Scenario: Clearing recorded transcript
- **WHEN** the user taps `"پاک کردن"` inside `CompactTranscriptCapsule`
- **THEN** any active recording stops and `messageText` is cleared to an empty string

### Requirement: React Web Microphone Permission Flow Including iOS WebKit
Before starting recording, the client SHALL verify microphone permission without blocking screen entry. If permission is not granted, it SHALL show `MicPermissionDialog` explaining why and how to allow access, and SHALL trigger `navigator.mediaDevices.getUserMedia({ audio: true })` synchronously within the user tap on iOS Safari/Chrome WebKit without relying on unsupported `navigator.permissions.query`.

#### Scenario: Requesting and recovering from denied microphone permission
- **WHEN** the user taps `"اجازه دادن"` in `MicPermissionDialog` and the browser denies permission or throws `NotAllowedError`
- **THEN** the dialog transitions to its permanently-denied Coral troubleshooting state (`"دسترسی مسدود شده است"`) with a `"تلاش مجدد"` button

### Requirement: React Web Real-Time Web Audio PCM16 Streaming over WebSocket
When `SttEngine.APP` is active, the client SHALL maintain a persistent WebSocket to `WS /api/v2/stt/live` (with `?token=<JWT>` when authenticated), capture microphone audio via Web Audio API (`echoCancellation`, `noiseSuppression`, `autoGainControl`), downsample from hardware sample rate to mono 16kHz signed little-endian PCM16 binary frames, buffer up to 60 chunks while connecting, and send `{"type":"stop"}` on stop.

#### Scenario: Streaming live voice and handling partial and final transcripts
- **WHEN** `SttWebSocketClient` receives `ready` and the user speaks English into the microphone
- **THEN** captured 16kHz PCM16 binary frames stream to `/api/v2/stt/live`, `partial` updates preview live as `sessionFinalizedTranscript + partial`, and `final` commits each utterance into `sessionFinalizedTranscript`

#### Scenario: Reconnecting when STT WebSocket drops or reports an error
- **WHEN** `/api/v2/stt/live` closes unexpectedly, times out, reports `server_busy`, or the browser fires `offline`
- **THEN** active recording stops, `CompactConnectionWarningCapsule` (`"ارتباط با سرور صوتی قطع است."`) and `AppleDisconnectedButton` appear, and tapping `"تلاش مجدد"` reconnects the WebSocket (`AppleConnectingButton` orbital halo)

### Requirement: React Web 5-Second Silence Auto-Pause and Browser Speech Engine Option
The client SHALL monitor RMS voice activity (`> 0.003`) and STT transcript activity to automatically stop recording after 5 seconds of continuous silence. `ChatSettingsSheet` SHALL allow selecting `SttEngine.APP` (default) or `SttEngine.BROWSER` (Web Speech API `en-US` with `en` fallback) ONLY when supported (`!isIOS && (SpeechRecognition || webkitSpeechRecognition)`), persisting the choice locally.

#### Scenario: Auto-pausing recording after 5 seconds of silence
- **WHEN** recording is active and neither RMS voice activity nor STT transcript updates occur for 5000 ms
- **THEN** the client stops audio capture, flushes remaining PCM16 chunks, sends `{"type":"stop"}`, and keeps any recognized `messageText` ready for review or sending

#### Scenario: Hiding browser STT option on iOS WebKit
- **WHEN** the user opens `ChatSettingsSheet` on iOS Safari or Chrome for iOS
- **THEN** `hasBrowserSupport` evaluates to `false` and only `"سرویس صوتی هوشمند اپلیکیشن"` (`SttEngine.APP`) is presented
