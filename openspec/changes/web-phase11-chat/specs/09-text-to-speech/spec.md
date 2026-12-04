# Spec Delta: 09-text-to-speech (React Web Kokoro TTS Playback & iOS Audio Unlock)

## ADDED Requirements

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
