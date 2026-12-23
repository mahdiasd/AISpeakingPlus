# Proposal: Web Phase 11 — AI Stage Chat, Real-Time STT, TTS & In-Chat Dictionary (`07-ai-stage-chat`, `08-speech-to-text`, `09-text-to-speech`, `13-dictionary`)

## Why
In the React web client (`web/apps/client-app`), `/chat/:stageId` currently renders `ChatPlaceholderPage`, leaving the core conversational English-learning loop unimplemented on the web SPA even though Home (`/home`) and StageList (`/stages`) already route users into `/chat/{stageId}`. Meanwhile, the KMP Compose implementation (`feature/chat/`, `sharedUI/`, `webApp/.../WebAudioBridge.kt`, `webApp/.../index.html`) defines the complete 2026 Apple Liquid Glass chat experience—including real-time SSE AI dialogue streaming, grammar coaching, WebSocket PCM16 streaming STT (`WS /api/v2/stt/live`), Kokoro TTS audio preloading and iOS WebKit playback unlocking, conversational hints, objective/level/settings sheets, interactive word-token dictionary lookup + Leitner saving, and rubric star evaluation—all backed by existing Ktor server endpoints.

## What Changes
- **Backend (`server/`)**: No breaking API changes required. Existing endpoints (`GET /api/v2/stages/{stageId}`, `POST /api/v2/stages/{stageId}/chat/stream`, `POST /api/v2/stages/{stageId}/chat`, `POST /api/v2/stages/{stageId}/hint`, `POST /api/v2/stages/{stageId}/evaluate`, `WS /api/v2/stt/live`, `POST /api/v2/stt/transcribe`, `GET /api/v2/tts/*`, `POST /api/v2/dictionary/lookup`, `POST /api/v2/leitner/cards`, `/audio_cache/words/{filename}`) already support guest (where allowed by `enforceStageAccess`) and authenticated JWT sessions. Vite dev/preview proxy (`web/apps/client-app/vite.config.ts`) will also forward `/audio_cache` alongside `/api` (`ws: true`), `/uploads`, and `/resources`.
- **Domain (`@aispeaking/domain`)**:
  - Add `models/chat.ts` (`ChatMessage`, `ChatUserMessage`, `ChatAiMessage`, `ChatWaitingForAi`, `AiVoiceState`, `ChatStatus`, `StageChatTurnResult`, `StageChatStreamEvent`, `EvaluationSession`, `GrammarErrorDetail`, `HintSuggestion`).
  - Add `models/stt.ts` (`SttEngine`, `SttConnectionStatus`, `SttStreamEvent`, `SttTranscribeResult`) and `models/tts.ts` (`TtsVoice`, `SynthesizeAudioResult`).
  - Add repositories (`ChatRepository` or extend `StageRepository` with `chat` / `streamChat` / `hint` / `evaluate`, `SttRepository`, `TtsRepository`) and use cases (`SendStageChatMessageStreamUseCase`, `SendStageChatMessageUseCase`, `RequestStageHintUseCase`, `SubmitStageEvaluationUseCase`, `GetSttEngineUseCase`, `SaveSttEngineUseCase`, `SynthesizeTtsUseCase`).
- **API Client (`@aispeaking/api`)**:
  - Add `dto/chatDto.ts`, `mappers/chatMapper.ts`, SSE streaming client for `POST /api/v2/stages/{stageId}/chat/stream` (parsing `chunk`, `text_done`, `done`, `error`, and `: keep-alive` comments), and REST methods for `/chat`, `/hint`, and `/evaluate`.
  - Add `SttWebSocketClient` (`WS /api/v2/stt/live?token=<JWT>` with 60-chunk pre-connect queue, binary PCM16 frames, JSON `ready`/`partial`/`final`/`error`, and `{"type":"stop"}` control frame), `SttApi` (`POST /api/v2/stt/transcribe`), `SttRepositoryImpl` (persisting selected engine in `BrowserStorageAdapter`), and `TtsApi` / `TtsRepositoryImpl`.
  - Reuse existing `DictionaryApi` / `DictionaryRepositoryImpl` and `LeitnerApi` / `LeitnerRepositoryImpl`.
- **Design System (`@aispeaking/ui`)**:
  - Export missing icons required by Chat (e.g., `LampIcon`, `MicrophoneIcon`, `SendIcon`, `TranslateIcon`, `SpellCheckIcon`, `SettingsIcon`, `ExitIcon`, `PauseIcon`) and shared Apple Liquid Glass chat surface tokens (Royal Azure, Electric Indigo, Siri Cyan, Champagne Gold, Apple Coral, dark/light specular rims) plus `DictionaryDetailSheet` if shared across `chat` and `leitner`.
- **Feature Package (`@aispeaking/feature-chat`)**:
  - Create an isolated vertical feature package (`web/packages/features/chat`) following MVI (`ChatContract.ts`, `useChatController.ts`) and browser audio/speech adapters (`WebAudioPlaybackEngine.ts`, `WebSpeechRecorder.ts`) with full Compose UI/UX parity:
    1. Responsive fullscreen scene (`AsyncStageBackground` portrait artwork + dark/light vignette scrims; adaptive ambient blurred backdrop on desktop viewports `>= 768px` preserving centered conversation ergonomics with zero horizontal overflow).
    2. Floating Liquid Glass `ChatToolbar` (`"هدف مرحله"` chip, stage title & `"سطح {userLevel}"` capsule, Gold `"پایان"` / `"در حال بررسی"` button, and optional progress tracker).
    3. LTR English transcript (`AiChatItem` with 4-dot `IridescentTypingDots`, streaming typewriter reveal, expandable RTL Persian translation, 4-action row `پخش`/`توقف` + waveform, `ترجمه`, `دیکشنری`, `کپی` + top clipboard toast; `UserChatItem` with Azure-Indigo glass gradient bubble, 50%-straddling grammar badge, `CurvedDashLine` + Champagne Gold `GrammarTipCard`, and Coral retry chip; `YourTurnState` empty card `"نوبت توئه!"`).
    4. Dockless floating `ChatBottomBar` (fluidly hides when AI is speaking unless spotlight guide is active), 3-button centered voice cluster expanding smoothly to corners on active recording or `TEXT` mode, 13-bar symmetric `AppleRecordingActiveWaveformButton` + dynamic bottom blue aura, `"در حال آماده‌سازی…"` amber capsule, orbital `AppleConnectingButton`, Coral `AppleDisconnectedButton` + `CompactConnectionWarningCapsule`, `CompactTranscriptCapsule` (`"رونویسی همزمان صدا"` + `"ویرایش متن"` + `"پاک کردن"` + pulsing cyan cursor), and `AppleCompactInputField` (`"Type in English…"`, Enter to send).
    5. All Compose sheets & modals: `ObjectiveSheet`, `LanguageLevelSheet`, `ChatSettingsSheet` (App WebSocket STT vs Browser Web Speech API), `MicPermissionDialog` (with iOS Safari/Chrome WebKit support), `HintConfirmDialog` + `HintSuggestionCue`, `ChatExitConfirmDialog`, `FinishConversationDialog` (`EvaluationSummaryView` + `GrammarErrorsDetailView`), `WordTokenSelectorSheet`, `DictionaryDetailSheet`, and 3-step `AppGuideHost` tour (`chat_mic`, `chat_objective`, `chat_hint`).
- **Client App (`@aispeaking/client-app`)**:
  - Wire chat, STT, TTS, and dictionary use cases in `src/di/container.ts`, add lazy-loaded `ChatRoute.tsx` in `src/App.tsx`, and replace `ChatPlaceholderPage`.

## Capabilities

### New Capabilities
<!-- None — implements and specifies full Compose parity for existing chat, STT, TTS, and dictionary capabilities on React web. -->

### Modified Capabilities
- `07-ai-stage-chat`: specify the full Compose-parity chat screen UI, Apple Liquid Glass styling, MVI state/auto-scroll lifecycle, SSE streaming turn protocol, starter AI greeting, hints, objective/level/exit/evaluation sheets & rubric alignment, guest local progress, and 3-step guide tour.
- `08-speech-to-text`: specify the dockless voice footer states, real-time Web Audio PCM16 16kHz downsampling and WebSocket streaming (`WS /api/v2/stt/live`), 60-chunk pre-connect buffering, 5-second silence auto-pause VAD, Browser Web Speech API mode with iOS WebKit bypass, `ChatSettingsSheet`, `MicPermissionDialog`, offline handling, and HTTP batch transcribe fallback.
- `09-text-to-speech`: specify iOS WebKit synchronous audio context unlocking/priming, buffer preloading and playback (`AudioBufferSourceNode` + `HTMLAudioElement` fallback), single-active-message voice tracking (`currentlyPlayingUid`), auto-play on AI turn completion, auto-evaluation post-playback timing, and TTS REST/audio endpoints.
- `13-dictionary`: specify in-chat `WordTokenSelectorSheet` contiguous multi-word token selection, `DictionaryDetailSheet` integration from `AiChatItem`, Kokoro pronunciation playback inside the dictionary sheet, and one-tap `+ افزودن به لایتنر` saving.

## Impact
- **New web package**: `web/packages/features/chat` (`@aispeaking/feature-chat`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app` (`vite.config.ts`, `container.ts`, `App.tsx`, `ChatRoute.tsx`).
- **No changes** to `server/` business logic or Android/KMP Compose UI (`feature/chat`).
