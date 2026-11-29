# Design: Text to Speech (TTS)

## Server (`feature/tts`)
- `TtsConfig` configures `kokoro-multi-lang-v1_0` with `defaultSid = 3`, `defaultSpeed = 1.0f`, and `audio_cache` directory.
- `TtsRouting` registers `/voices`, `/synthesize`, and `/speak` under `/api/v2/tts` and `/api/v1/tts`.
- `GET /speak` streams cached WAV files with `Content-Type: audio/wav` and `Cache-Control: public, max-age=86400`.

## Client
- `StageAudioController` in `:sharedUI` handles cross-platform audio playback for both Chat and Leitner/Dictionary.
