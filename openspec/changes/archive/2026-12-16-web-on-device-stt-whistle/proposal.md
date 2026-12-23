# Proposal: Web On-Device Speech-to-Text with Cactus Whistle (`08-speech-to-text`)

## Why
Currently, the React web client (`web/apps/client-app`, `@aispeaking/feature-chat`) defaults to `SttEngine.APP`, which streams microphone audio over WebSocket (`WS /api/v2/stt/live`) to a backend `sherpa-onnx` instance capped at a small number of concurrent sessions (`maxConcurrentStreams`, default 2). Meanwhile, browser-native `SpeechRecognition` (`SttEngine.BROWSER`) is unavailable on iOS WebKit and requires external Google/Apple cloud speech servers that can fail or lag for users in Iran. Running Speech-to-Text **on-device** in the browser with **Cactus (`v4.2.2` WASM) + Whistle (`whistle.cact`, ~18.4 MB total)**—self-hosted on our own Nginx server (currently `staging.aispeaking.ir` only; `production` will be configured upon release)—eliminates server STT concurrency bottlenecks, reduces audio latency, works on iOS Safari without `SharedArrayBuffer` / COOP-COEP headers, and lets us A/B evaluate Whistle's accuracy on Persian-accented English alongside our existing `APP` and `BROWSER` engines.

## What Changes
- **Server / Infrastructure (Nginx & Static Assets)**:
  - Host pinned Apache-2.0 Cactus WASM runtime (`cactus.js`, `cactus.wasm` from `Cactus-Compute/cactus` `v4.2.2`) and `whistle.cact` (`Cactus-Compute/whistle`) on our server under `/models/stt/` with `application/wasm` MIME type, gzip compression for JS/WASM, exact `Content-Length` on `.cact` for download progress, and immutable caching headers.
  - Add `/models` proxy entry in `web/apps/client-app/vite.config.ts` for local development.
- **Domain (`@aispeaking/domain`)**:
  - Extend `SttEngine` in `web/packages/domain/src/models/stt.ts` to `'APP' | 'BROWSER' | 'ON_DEVICE'` (with `'ON_DEVICE'` as the temporary default on React web when no prior user preference is saved, keeping `'APP'` and `'BROWSER'` selectable).
  - Add `OnDeviceSttState` / download progress model types so the UI can show one-time model download progress and ready/fallback state.
- **API Client / Local STT Engine (`@aispeaking/api`)**:
  - Implement a Web Worker (`cactusStt.worker.ts`) and `OnDeviceSttSession` / `OnDeviceSttClient` implementing the existing `SttSession` / `SttStreamEvent` contract (`ready`, `partial`, `final`, `error`, `disconnected`).
  - Cache `cactus.js`, `cactus.wasm`, and `whistle.cact` permanently in the browser **Cache API** (`aispeaking-stt-cactus-v4.2.2`) so the ~18.4 MB download occurs only once per device.
  - Wire `SttRepositoryImpl` to route `'ON_DEVICE'` to the local worker and fall back gracefully to `'APP'` (server WebSocket) if Cache API / WASM initialization fails.
- **Chat Feature (`@aispeaking/feature-chat`)**:
  - Update `WebSpeechRecorder.ts` to expose raw 16 kHz mono `Float32Array` samples (`onFloatSamples`) directly to on-device STT, avoiding redundant `Float32 -> PCM16 -> Float32` conversion while preserving existing RMS VAD (`VOICE_RMS_THRESHOLD = 0.003`) and 5-second silence auto-pause.
  - Update `useChatController.ts` and `ChatSettingsSheet` to include the third engine option (`هوش مصنوعی آفلاین (Whistle)` / On-Device) alongside `سرویس هوشمند اپلیکیشن` (`APP`) and `مرورگر` (`BROWSER`), show an explicit `OnDeviceModelDownloadDialog` on Chat entry when the English model is not yet cached (with simple non-technical Persian copy, a circular download indicator + linear progress bar, and an option to fall back to server STT), and pass stage keywords for Whistle keyword biasing when available.

## Capabilities

### New Capabilities
<!-- None — extends existing `08-speech-to-text` capability with an on-device browser engine. -->

### Modified Capabilities
- `08-speech-to-text`: Add `SttEngine.ON_DEVICE` (Cactus Whistle WASM) alongside `APP` and `BROWSER`, set `ON_DEVICE` as the temporary default on React web, specify self-hosted `/models/stt/` static delivery + browser Cache API persistence, Web Worker non-blocking execution, and automatic fallback to `APP` on initialization failure.

## Impact
- **Server Nginx (`/etc/nginx/sites-available/aispeaking.ir`)**: New `location /models/stt/` static block + `/var/www/aispeaking.ir/html/models/stt/` files (~18.4 MB). No Ktor backend code changes required.
- **Web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/features/chat`, `web/apps/client-app` (`vite.config.ts`, `container.ts`).
- **Android / KMP**: Unchanged in this change.
