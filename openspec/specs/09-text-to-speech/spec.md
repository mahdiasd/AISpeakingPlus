# 09-text-to-speech Specification

## Purpose

Defines English text-to-speech synthesis using Kokoro TTS, including voice listing, cached WAV synthesis and streaming, and client playback state tracking.

## Requirements

### Requirement: Available TTS Voices Listing
The server SHALL return the list of available Kokoro TTS voices (`TtsVoiceInfo`) on `GET /api/v2/tts/voices` (and legacy `/api/v1/tts/voices`).

#### Scenario: Fetching available TTS voices
- **WHEN** a client or admin panel requests `GET /api/v2/tts/voices`
- **THEN** the server returns the list of available voices with ID, name, gender, and accent

### Requirement: Speech Synthesis and Direct Audio Streaming with Disk Cache
The server SHALL synthesize English text with configurable `voiceId` and `speed` on `POST /api/v2/tts/synthesize` (rejecting blank text with `400 Bad Request`) and stream `audio/wav` with `Cache-Control: public, max-age=86400` on `GET /api/v2/tts/speak`, caching generated audio files in `audio_cache`.

#### Scenario: Synthesizing English text into an audio URL
- **WHEN** a client sends a non-blank text payload to `POST /api/v2/tts/synthesize`
- **THEN** the server generates or retrieves the cached WAV file in `audio_cache` and returns `audioUrl`, `durationMs`, `sampleRate`, `voiceId`, and `voiceName`

#### Scenario: Rejecting blank synthesis text
- **WHEN** the text passed to `POST /api/v2/tts/synthesize` or `GET /api/v2/tts/speak` is blank
- **THEN** the server responds with `400 Bad Request`

### Requirement: Client Audio Playback Tracking
The client SHALL play synthesized AI message and word audio via `StageAudioController` while tracking `currentlyPlayingUid` and `isModelSpeaking` in `ChatUiState`.

#### Scenario: Playing an AI chat message audio
- **WHEN** a user taps the play icon on an AI message bubble
- **THEN** `StageAudioController` plays the audio file and `currentlyPlayingUid` is set to that message's ID

### Requirement: Primary 9Router TTS Combos (Gender-Aware) with Automatic Kokoro Fallback
When `EDGE_TTS_ENABLED=true` (default in `server/docker-compose.yml` pointing to 9Router at `http://host.docker.internal:20128` with `EDGE_TTS_API_KEY`), `TtsService` SHALL synthesize speech first via the OpenAI-compatible `POST /v1/audio/speech` endpoint using `EDGE_TTS_MALE_MODEL` (`tts-male`) when `voiceInfo.gender == MALE` and `EDGE_TTS_FEMALE_MODEL` (`tts-female`) when `voiceInfo.gender == FEMALE`, caching results as `edge_<md5>.wav` (keyed by text, model/combo, voice, and speed) in `audio_cache`; if 9Router fails or times out, `TtsService` SHALL automatically fall back to Kokoro-82M.

#### Scenario: Gender-routed 9Router combo succeeds as primary engine
- **WHEN** `EDGE_TTS_ENABLED=true` and `TtsService.synthesize()` is called with a male or female `voiceId`
- **THEN** `TtsService` sends `model: "tts-male"` (for male) or `model: "tts-female"` (for female) to 9Router `/v1/audio/speech`, caches `edge_<md5>.wav` in `audio_cache`, and returns it without invoking Kokoro-82M

#### Scenario: 9Router TTS failure falls back to Kokoro-82M
- **WHEN** `EDGE_TTS_ENABLED=true` and 9Router or all upstream TTS providers in the combo fail, time out (`EDGE_TTS_TIMEOUT_MS`), or return an invalid WAV payload
- **THEN** `TtsService` logs a warning and transparently synthesizes the audio using Kokoro-82M (or platform fallback)

### Requirement: 9Router TTS Provider & Combo Management (Gradium + Extensibility)
On the staging server, `9Router` (`https://staging.aispeaking.ir/9router/`, internal `http://127.0.0.1:20128`) SHALL host two gender-separated TTS combos (`tts-male` and `tts-female`, stored with `kind = NULL` so they appear in **Combo & Vision Adapter**), initially backed by `selfhosted-tts` ("Gradium TTS") bridged via `gradium-tts-proxy` (`pm2` process on `127.0.0.1:5055` -> `https://api.gradium.ai/api/speech/tts` through `xray` proxy `127.0.0.1:10809`).

#### How to Add New TTS Providers or Voices Without Backend Changes
1. **Built-in 9Router TTS provider:** Open `https://staging.aispeaking.ir/9router/dashboard/media-providers/tts`, select the provider, and connect your API key.
2. **Non-OpenAI REST TTS provider (like Gradium):** Run a lightweight local OpenAI-compatible `/v1/audio/speech` adapter on `127.0.0.1:<port>` (via `pm2`) and add a **Self-hosted TTS** (`selfhosted-tts`) connection in `9Router` pointing to `http://127.0.0.1:<port>` with the provider's API key.
3. **Assign to gender combos:** Open **Combo & Vision Adapter** (`/9router/dashboard/combos`):
   - Add the provider's male voice entry (e.g., `selfhosted-tts/<model>/<male_voice_id>`) to **`tts-male`** (e.g., Gradium Owen: `3ZFJotntJMBwFIHQ`).
   - Add the provider's female voice entry (e.g., `selfhosted-tts/<model>/<female_voice_id>`) to **`tts-female`** (e.g., Gradium Laurel: `4E45q0XDPBKgotfA`).
   - Keep `tts-male` and `tts-female` ordered by priority; `9Router` automatically falls back down the combo list on rate limits or errors, and the Ktor backend falls back to Kokoro-82M if all combo entries fail.

### Requirement: Session-Long Audio Retention and Unlimited Replay
The server SHALL NOT delete synthesized chat audio (`audio_cache`) before the chat session ends, and the client SHALL retain each AI message's `audioUrl` for the whole session so the replay control is always available (re-synthesizing only when the previous attempt `Failed`).

#### Scenario: Replaying a finished message
- **WHEN** a message's audio has finished playing and the user taps play again
- **THEN** the same `audioUrl` plays again from the start

### Requirement: Exclusive Playback and Recording Interrupt
The client SHALL keep a single active audio playback: starting playback of one message pauses any other playing message or dictionary audio, and starting a recording pauses all playing audio.

#### Scenario: Starting another message while one is playing
- **WHEN** audio of message A is playing and the user taps play on message B
- **THEN** A stops (state `Stopped`) and B plays

#### Scenario: Recording while audio plays
- **WHEN** audio is playing and the user starts recording
- **THEN** all audio is paused and `currentlyPlayingUid` becomes null

### Requirement: React Web Audio Unlocking and Buffer Preloading for iOS WebKit
`WebAudioPlaybackEngine` SHALL unlock and resume a shared `AudioContext` (playing a silent 1-sample buffer once) synchronously during user gestures (`touchstart`, `touchend`, `click`, `mousedown`, `keydown`, record tap, send tap), and SHALL preload `audioUrl` responses into an in-memory decoded buffer cache using `AudioBufferSourceNode` with `HTMLAudioElement` (`playsinline`, `webkit-playsinline`) fallback.

#### Scenario: Unlocking audio before asynchronous AI SSE response returns
- **WHEN** the user taps Send or Record in `ChatBottomBar` on iOS Safari or Chrome WebKit
- **THEN** `primeAudioPlayback()` unlocks the `AudioContext` synchronously within the gesture so the subsequent `audioUrl` emitted on SSE `done` auto-plays without autoplay blocking

#### Scenario: Falling back to HTMLAudioElement when Web Audio decoding fails
- **WHEN** `AudioContext.decodeAudioData` rejects or `AudioContext` is unavailable for a synthesized `audioUrl`
- **THEN** `WebAudioPlaybackEngine` seamlessly falls back to `HTMLAudioElement` (`playsinline`) and still reports playback completion accurately

### Requirement: React Web Single-Active AI Voice Chip and Auto-Completion Synchronization
The client SHALL track `currentlyPlayingUid` in `ChatUiState`, automatically preload and play `done.audioUrl` (setting `voiceState = Playing` on that `AiChatItem` and `Stopped` on all others), toggle play/stop via `AiVoiceChip` (showing a 5-bar animated Azure-Indigo equalizer while playing), and defer auto-evaluation until playback ends (with a 25-second safety timeout) when `objectiveCompleted || turnsCount >= maxTurns`.

#### Scenario: Auto-playing AI voice on SSE done and triggering post-audio auto-evaluation
- **WHEN** an AI turn completes with `audioUrl != null` and `objectiveCompleted == true`
- **THEN** `AiVoiceChip` animates in `Playing` state until audio finishes (or 25 seconds elapse), resets to `Stopped`, and then waits 500 ms before submitting stage evaluation

#### Scenario: Toggling between playing and stopping AI message audio
- **WHEN** the user taps `AiVoiceChip` on a ready AI message (`hasAudio == true`) or taps another audio source (such as dictionary pronunciation)
- **THEN** any currently active playback stops immediately, `currentlyPlayingUid` updates, and the tapped message plays or stops cleanly
