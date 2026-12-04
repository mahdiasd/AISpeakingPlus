# Design: Web Phase 11 — AI Stage Chat, Real-Time STT, TTS & In-Chat Dictionary

## Context
See [proposal.md](./proposal.md) for motivation and affected packages.
On KMP Compose (`feature/chat/` + `sharedUI/`), the chat experience is driven by `ChatViewModel` and `DefaultStageAudioController`, with browser audio/speech/permission bridges implemented in `webApp/src/commonMain/kotlin/ir/aispeaking/web/WebAudioBridge.kt` and `webApp/src/commonMain/resources/index.html`. On Ktor (`server/`), all REST, SSE, WebSocket, TTS, and Dictionary endpoints are already deployed and documented via OpenAPI 3.0.3. On React Web (`web/`), `/home` and `/stages` already route to `/chat/:stageId`, which currently mounts `ChatPlaceholderPage`, and `DictionaryApi` + `LeitnerApi` already exist in `@aispeaking/api`.

## Goals / Non-Goals

**Goals:**
- Achieve visual, behavioral, and protocol parity with Compose `ChatScreen`, `ChatViewModel`, and `WebAudioBridge` inside an isolated `@aispeaking/feature-chat` package using MVI (`ChatContract.ts`, `useChatController.ts`).
- Implement reliable browser real-time STT (`WS /api/v2/stt/live` + Web Audio 16kHz PCM16 capture + Web Speech API option) and Kokoro TTS playback (`WebAudioPlaybackEngine` with iOS WebKit synchronous unlocking, preloading, and `HTMLAudioElement` fallback).
- Support both mobile (`< 768px`) and desktop (`>= 768px`) viewports seamlessly in `dir="rtl"` (with strict `dir="ltr"` + `unicode-bidi: isolate` on English chat bubbles, inputs, hints, grammar corrections, tokens, and IPA phonetics) and both dark and light themes.
- Respect `prefers-reduced-motion`, `100dvh` + `env(safe-area-inset-*)`, `>= 16px` input font sizes (preventing iOS auto-zoom), and zero cross-feature imports.

**Non-Goals:**
- Modifying Ktor backend business logic or schemas (`stageRouting.kt`, `StageChatService.kt`, `progressRouting.kt`, `SttRouting.kt`, `TtsRouting.kt`, `DictionaryRouting.kt`).
- Modifying KMP Compose UI (`feature/chat`) or legacy `webApp/`.
- Adding third-party heavy UI/carousel/animation libraries (use native Web Audio API, CSS animations/transitions on `transform`/`opacity`, SVG `CurvedDashLine`, and `@aispeaking/ui`).

## Decisions

### 1. Isolated Feature Package (`@aispeaking/feature-chat`) & Clean Architecture Layers
- **Decision**: Place pure TypeScript chat, STT, and TTS domain models, repository interfaces, and use cases in `@aispeaking/domain`; DTOs, mappers, SSE stream parser, `SttWebSocketClient`, `SttApi`, and `TtsApi` in `@aispeaking/api`; shared icons and Liquid Glass tokens in `@aispeaking/ui`; and all Chat React UI + browser audio/speech adapters in `web/packages/features/chat` (`@aispeaking/feature-chat`), lazy-loaded via `ChatRoute.tsx` in `@aispeaking/client-app`.
- **Rationale**: Strictly adheres to `AGENTS.md` Clean Architecture and vertical feature isolation rules (`@aispeaking/feature-*` imports only `@aispeaking/domain` and `@aispeaking/ui`) and keeps STT/TTS/SSE code out of the initial bundle.
- **Note on Dictionary Sheet Sharing**: `@aispeaking/feature-leitner` or `@aispeaking/ui` can host a reusable `DictionaryDetailSheet` if shared; since `AGENTS.md` forbids cross-feature imports (`feature-chat` importing `feature-leitner`), either place `DictionaryDetailSheet` in `@aispeaking/ui` (as a pure presentational view taking props) or provide a feature-local `DictionaryDetailSheet` matching Compose's `SharedDictionaryDetailSheet` forwarding pattern. Placing the pure presentational `DictionaryDetailSheet` in `@aispeaking/ui` avoids duplicating markup cleanly.

### 2. Server Communication Architecture (REST, SSE, WebSocket)
1. **Stage & User Profile Initialization**:
   - Check tier via `GetCurrentAccessTierUseCase`. Only fetch `GET /api/v2/auth/me` when `tier !== 'GUEST'` (preventing `401` on guest sessions); default guest `userLevel` to `'A1'`.
   - Fetch `GET /api/v2/stages/{stageId}` (`StageRepository.getStageDetail`). On `401`/`402`/`403`/`404`/network error, render `StageLoadErrorState` with retry and back actions.
   - If `stage.initialSpeaker === 'Model'`, immediately open `POST /api/v2/stages/{stageId}/chat/stream` with `{ message: null, history: [], userLevel }` and `ai_init_${Date.now()}` placeholder bubble.
2. **AI Chat Streaming (`POST /api/v2/stages/{stageId}/chat/stream`)**:
   - Use native `fetch` with `Accept: text/event-stream`, `Content-Type: application/json`, optional `Authorization: Bearer <token>`, and `AbortController` linked to unmount/replay/cancel.
   - Parse SSE frames incrementally from `response.body.getReader()` + `TextDecoder({ stream: true })`, splitting on `\n\n` (handling `\r\n` normalization):
     - Ignore empty lines and comment/keep-alive lines (`: keep-alive`, `ping`, `keepalive`, `keep-alive`).
     - Decode JSON `data:` payload `{ type, delta, payload, message }`:
       - `chunk`: append `delta` to `accumulatedText`; update AI bubble text while `isModelSpeaking = true`.
       - `text_done`: finalize user grammar status (`grammarFeedbackFa`, `correctedSentence`, `hasGrammarError`), finalize AI text + `translatedMessage` + `objectiveCompleted`, and immediately set `isModelSpeaking = false` so the bottom dock rises into view before TTS finishes synthesizing.
       - `done`: update `audioUrl`, set `isObjectiveCompleted = isTurnGoalCompleted || prev`, trigger `preloadVoice(audioUrl)` and `playVoice(audioUrl)`. On playback end (or 25s timeout if audio hangs; or 900ms if `audioUrl` is null), auto-submit evaluation when `!hasDismissedAutoFinishDialog && (isGoalCompleted || turnsCount >= maxTurns)`.
       - `error` or stream abort before `done`: mark `ChatUserMessage` as `Failed`, remove AI placeholder, decrement `turnsCount`, set `isModelSpeaking = false`, and expose `"ارسال نشد؛ دوباره تلاش کن"` retry action.
   - Also implement non-streaming `POST /api/v2/stages/{stageId}/chat` in `StageApi` for parity with `StageRepository`.
3. **Hint & Evaluation Endpoints**:
   - `POST /api/v2/stages/{stageId}/hint`: sends `{ messages: history, userLevel }`, increments `hintsUsedCount` **only** on `DataResult.Success`.
   - `POST /api/v2/stages/{stageId}/evaluate`: when `objectiveCompleted === false`, short-circuits locally to a 0-star / 0-score `EvaluationSession` with Compose's exact guidance message (`"مکالمه قبل از اینکه به هدف برسی تموم شد..."`). When `objectiveCompleted === true`, posts `{ objectiveCompleted, hintsUsedCount, turnsCount, grammarErrorsCount, grammarErrors, transcript }` to `/evaluate`, reconciles `maxOf(server, local)` grammar errors, enforces rubric (`penalties = hints + errors`: `0→3★/100`, `1→2★/85`, `2→1★/70`, `3+→0★/50`), and if `tier === 'GUEST'`, persists `LocalGuestProgress` locally. On network failure during evaluation, falls back to the same local rubric calculation so the learner is never blocked from seeing their summary.
4. **Live STT WebSocket (`WS /api/v2/stt/live`)**:
   - Construct `ws://` / `wss://` URL from `window.location` (or configured API base), appending `?token=${encodeURIComponent(token)}` when a JWT exists (browsers cannot set `Authorization` headers on `WebSocket`).
   - Lifecycle mirrors `SttWebSocketClient.kt`:
     - Connect automatically when entering chat with `SttEngine.APP`.
     - Buffer up to 60 outbound PCM16 chunks while socket state is `CONNECTING`, flushing them immediately upon open/ready so the first syllable is never lost.
     - Send mono 16kHz signed little-endian PCM16 frames as binary `ArrayBuffer` (`Uint8Array`).
     - Send `JSON.stringify({ type: 'stop' })` on recording stop.
     - Handle JSON text frames (`ready` -> `CONNECTED`, `partial` -> update preview `sessionFinalizedTranscript + partial` + reset silence timer, `final` -> append to `sessionFinalizedTranscript` + reset silence timer, `error` -> stop recording and show `ERROR` with message/`server_busy`, socket `onclose` -> stop recording and show `DISCONNECTED`).
5. **TTS & Dictionary Audio Serving**:
   - AI `audioUrl` values returned by the server (e.g. `/api/v1/tts/audio/kokoro_*.wav` or `/api/v2/tts/audio/...`) and dictionary `audioUrl` values (`/audio_cache/words/*.mp3|.wav` or `/api/v2/tts/speak?text=...`) are resolved against origin.
   - Update `web/apps/client-app/vite.config.ts` `sharedProxy` to proxy `/audio_cache` alongside `/api`, `/uploads`, and `/resources`.

### 3. Real-Time Browser Audio Capture & iOS WebKit Compatibility
- **Decision**: Implement `WebSpeechRecorder` using `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })`, creating `AudioContext` at the device's native sample rate (avoiding `NotSupportedError` on iOS Safari when passing custom `16000` sample rate) and downsampling in software to 16kHz float -> little-endian PCM16. Prefer `AudioWorkletNode` (via inline `Blob` URL processor so zero extra worker bundle setup is needed) with automatic fallback to `ScriptProcessorNode(2048, 1, 1)` + zero-gain output node.
- **Voice Activity & 5-Second Silence Timer**: Compute frame RMS (`Math.sqrt(sumSquares / len)`). Whenever `rms > 0.003` or an STT `partial`/`final` event arrives, reset the 5000 ms silence timeout. When 5000 ms elapse without activity, stop recording cleanly and flush remaining chunks + `{"type":"stop"}`.
- **iOS WebKit Guards (ported from `index.html`)**:
  - Detect `isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)`.
  - On `isIOS`: return `hasNativeRecognition() = false` (forcing `SttEngine.APP` Web Audio PCM16 streaming), skip `navigator.permissions.query({ name: 'microphone' })` (which throws `TypeError` on WebKit iOS) and rely on `localStorage('mic_perm_granted')` + synchronous `getUserMedia` inside the user click handler.
  - Attach global passive capture listeners (`touchstart`, `touchend`, `click`, `mousedown`, `keydown`) + synchronous `primeAudioPlayback()` in `sendMessage` and `toggleRecording(true)` to resume `AudioContext` and play a 1-sample silent buffer once so iOS Safari permits subsequent async TTS playback.
- **Browser STT Fallback (Non-iOS)**: When `SttEngine.BROWSER` is selected, run `SpeechRecognition` / `webkitSpeechRecognition` (`lang = 'en-US'`, `interimResults = true`, `continuous = !isMobile`). On `audio-capture`, `network`, `start_failed`, or >4 consecutive errors, fall back to Web Audio PCM16 recording and submit WAV (`_pcmToWav`) to `POST /api/v2/stt/transcribe`.

### 4. 2026 Apple Liquid Glass Styling & Desktop/Mobile Layout
- **Background & Viewport**: Fullscreen `100dvh` (`position: relative; overflow: hidden`) with `AsyncStageBackground`. On mobile (`< 768px`), render edge-to-edge `stage.backgroundUrl` (`object-fit: cover; object-position: 36% 18%`). On desktop (`>= 768px`), render a blurred ambient backdrop of `stage.backgroundUrl` (`filter: blur(28px) scale(1.08)`) behind a centered glass chat stage shell (`max-width: 820px`, crisp `backgroundUrl` layer + dark/light vignette scrims) so portrait artwork never stretches or clips awkwardly while keeping generous breathing room around bubbles and footer.
- **Bubbles & Grammar Coaching**:
  - `UserChatItem`: `max-width: 310px` (mobile) / `440px` (desktop), `border-radius: 20px 6px 20px 20px`, Royal Azure -> Electric Indigo translucent gradient (`#0A84FF` -> `#5E5CE6`), specular top rim, bottom-right straddling badge (`transform: translateY(50%)`), and inline SVG `CurvedDashLine` (`24x32`) linking to Champagne Gold `GrammarTipCard`.
  - `AiChatItem`: `36px` `GameAvatar`, `border-radius: 6px 20px 20px 20px`, frosted `BubbleAi` surface, 4-dot `IridescentTypingDots` (`#38BDF8` bouncing keyframes), progressive typewriter reveal during streaming, expandable RTL Persian translation, and 4 action chips (`AiVoiceChip` with 5-bar animated equalizer, `AiTranslateChip`, `AiDictionaryChip`, `AiCopyIconButton`).
- **Dockless Footer (`ChatBottomBar`)**:
  - No outer dock container; floating glass circular buttons (`48px` hint & action buttons, `68px` center mic button).
  - Clustered center width (`280px`) in idle/preparing `VOICE` mode smoothly animating horizontal padding (`650ms cubic-bezier(0.4, 0, 0.2, 1)`) outward to `16px` edges during active recording or `TEXT` mode.
  - `AppleRecordingActiveWaveformButton`: 13 symmetric rounded vertical bars animated via CSS/requestAnimationFrame over a subtle dynamic bottom blue aura (`#007AFF` / `#0066FF`).
  - All animations disable or fall back cleanly under `@media (prefers-reduced-motion: reduce)`.
  - `AppleCompactInputField` uses `font-size: 16px` (`line-height: 22px`) on mobile touch screens so iOS Safari never auto-zooms on focus, while keeping Compose visual proportion cleanly.

### 5. Turn-Aware Auto-Scroll & Keyboard/IME Handling
- **Decision**: Track `userScrolledAwayThisTurn` via scroll events (`scrollHeight - scrollTop - clientHeight <= 24` determines `isAtBottom`). Reset `userScrolledAwayThisTurn = false` on each new user turn (`currentTurnUid`) or when the user scrolls back to the bottom. Automatically scroll the transcript container to its bottom anchor on: new user turn, grammar feedback expansion, new AI message, throttled streaming chunks (`120ms`), `isModelSpeaking` turning `false`, `inputMode === 'TEXT'`, and `window.visualViewport` resize (virtual keyboard opening).

## Risks / Trade-offs
- **AudioWorklet vs ScriptProcessorNode Across Browsers** → Mitigation: Load an inline Blob `AudioWorklet` module first and gracefully fall back to `ScriptProcessorNode(2048, 1, 1)` when `audioWorklet` is unavailable (e.g., restricted contexts or older Safari).
- **iOS Autoplay Blocking After Multi-Second LLM+TTS Delay** → Mitigation: Synchronously unlock/resume the shared `AudioContext` on every touch/send/record gesture (`primeAudioPlayback()`) and also handle fallback `HTMLAudioElement.play()` rejection gracefully by resetting `currentlyPlayingUid` to `Stopped` so the user can tap `پخش` manually.
- **SSE Streaming Over Proxies (Nginx / Vite)** → Mitigation: Server already sends `Cache-Control: no-cache`, `X-Accel-Buffering: no`, and `: keep-alive\n\n`; client `fetch` SSE reader handles partial UTF-8 chunks across network reads via `TextDecoder(..., { stream: true })` and ignores keep-alive comments.
- **Vite Dev Proxy for `/audio_cache`** → Mitigation: Add `/audio_cache` to `web/apps/client-app/vite.config.ts` `sharedProxy` so dictionary word pronunciations work seamlessly in local dev against staging.
