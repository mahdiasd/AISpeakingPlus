# Proposal: Text to Speech (TTS)

## Why

Offline English speech synthesis using Kokoro-82M, voice selection, disk audio caching, direct WAV streaming, and client playback tracking are implemented across client and server and require an OpenSpec baseline.

## What Changes

- **Voice Listing (`/api/v2/tts/voices`)**: Returns available Kokoro TTS voices (`TtsVoiceInfo`) with ID, gender, and accent.
- **Speech Synthesis & Streaming (`/api/v2/tts/synthesize`, `/api/v2/tts/speak`, `/api/v1/tts/*`)**: Synthesizes English text with `voiceId` and `speed`, caches WAV files in `audio_cache`, returns `SynthesizeResponse`, and streams `audio/wav` with `Cache-Control: public, max-age=86400`.
- **Client Playback Tracking (`StageAudioController`, `ChatViewModel`)**: Plays AI message and word audio while tracking `currentlyPlayingUid` and `isModelSpeaking`.

## Capabilities

### New Capabilities
- `07-text-to-speech`: Kokoro TTS voice listing, cached WAV synthesis/streaming, and client playback tracking.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `sharedUI/.../audio/StageAudioController`, `feature/chat/` (`ChatViewModel`, `AiChatItem`)
- **Server**: `server/.../feature/tts/` (`TtsRouting.kt`, `TtsService.kt`, `TtsConfig.kt`, `TtsModels.kt`)
