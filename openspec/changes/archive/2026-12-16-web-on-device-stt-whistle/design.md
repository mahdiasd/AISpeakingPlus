# Design: Web On-Device STT with Cactus Whistle

## Context
See `proposal.md` for motivation and scope, and `docs/on-device-stt-cactus/` for verified Cactus `v4.2.2` WASM ABI, benchmarks, and Nginx configuration details. Currently in `web/`:
- `WebSpeechRecorder.ts` captures microphone audio via `AudioContext`, downsamples to 16 kHz mono `Float32Array`, runs RMS VAD (`> 0.003`, 5s silence timeout), and converts to PCM16 for `SttWebSocketClient`.
- `useChatController.ts` consumes `SttRepository.connect()` (`SttSession`: `events: AsyncIterable<SttStreamEvent>`, `sendAudioFrame`, `stop`, `close`).

## Goals / Non-Goals

**Goals:**
- Run Cactus Whistle (`v4.2.2` WASM + `whistle.cact`, ~18.4 MB total) inside a dedicated Web Worker with zero main-thread UI blocking.
- Self-host all runtime and model files on `193.93.169.198` under `/models/stt/` behind Nginx so Iranian users download reliably at full speed.
- Cache all assets in browser **Cache API** so the 18.4 MB download occurs once per device.
- Keep `SttSession` / `SttRepository` abstractions intact so `useChatController.ts` handles `ON_DEVICE` and `APP` uniformly, with automatic fallback to `APP` if on-device initialization fails.
- Support stage keyword biasing (`keywords` parameter) and real-world accuracy testing alongside `APP` and `BROWSER`.

**Non-Goals:**
- Changing Ktor backend STT (`WS /api/v2/stt/live` / `sherpa-onnx`) or Android/KMP native STT.
- Using `SharedArrayBuffer` or `COOP/COEP` HTTP headers (not needed by single-threaded `cactus.wasm`).

## Decisions

1. **Dedicated Web Worker (`cactusStt.worker.ts`) in `@aispeaking/api`:**
   - **Rationale:** `cactus.wasm` is single-threaded Emscripten WASM; running `_cactus_stream_transcribe_process` on the main thread would freeze React 60fps animations and waveform meters.
   - **Alternative considered:** Running on main thread or using `AudioWorklet` for inference. `AudioWorklet` has strict real-time memory/allocation constraints; a standard `Worker` with `importScripts` (via Blob URL from cached `cactus.js`) + `createCactus({ wasmBinary })` is clean and proven.

2. **Direct `Float32Array` Path in `WebSpeechRecorder.ts`:**
   - **Rationale:** `WebSpeechRecorder` already produces 16 kHz mono `Float32Array` before calling `floatToPcm16()`. Adding an optional `onFloatSamples?: (samples: Float32Array) => void` avoids redundant `Float32 -> PCM16 -> Float32` conversion.
   - **Alternative considered:** Decoding PCM16 `Uint8Array` back to `Float32Array` inside the worker. That wastes CPU and memory allocations per frame.

3. **Self-Hosted `/models/stt/` on Nginx + Browser Cache API:**
   - **Rationale:** HuggingFace is often slow or blocked for Iranian users. Same-origin `/models/stt/` avoids CORS preflights and external CDN failures. Keeping `.cact` uncompressed in Nginx preserves `Content-Length` for accurate download progress bars.
   - **Alternative considered:** Bundling `whistle.cact` inside Vite `dist/` or `sw.js` precache. That would bloat every frontend deploy (`rsync`) and force a 17 MB download on the splash screen instead of lazy-loading on Chat entry.

4. **Temporary Default `'ON_DEVICE'` with Automatic Fallback to `'APP'`:**
   - **Rationale:** User wants Whistle active by default for real-world testing while keeping `APP` and `BROWSER` available. If Cache API is unavailable (e.g., restricted private mode) or WASM fails to allocate, `useChatController` transparently falls back to `APP`.

## Risks / Trade-offs
- **Non-native English accent WER** → Keep `APP` (`sherpa-onnx`) and `BROWSER` selectable in `ChatSettingsSheet` so users or testers can switch immediately and we can benchmark Whistle WER.
- **No official npm package for Cactus Web** → Pin exact `v4.2.2` WASM artifacts + SHA-256 checksums on our server and isolate the C-ABI bindings inside `cactusStt.worker.ts`.
- **Low-end mobile CPU lag during 1s streaming chunks** → Buffer 1-second (16,000 samples) chunks and gate silent frames via `WebSpeechRecorder` RMS VAD so the worker only runs inference during active speech.
