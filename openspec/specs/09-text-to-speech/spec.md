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
