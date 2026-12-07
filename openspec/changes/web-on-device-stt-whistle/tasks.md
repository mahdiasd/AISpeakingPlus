# Tasks: Web On-Device STT with Cactus Whistle

## 1. Server Static Hosting & Local Dev Proxy

- [x] 1.1 Download `cactus.js`, `cactus.wasm` (`v4.2.2`), and `whistle.cact` onto `193.93.169.198:/var/www/aispeaking.ir/html/models/stt/` and verify SHA-256 checksums (`sha256sum -c`).
- [x] 1.2 Add `location /models/stt/` to `/etc/nginx/sites-available/aispeaking.ir` (`application/wasm`, gzip for JS/WASM, exact `Content-Length` on `.cact`, immutable `Cache-Control`), reload Nginx, and verify `curl -I https://staging.aispeaking.ir/models/stt/cactus/v4.2.2/cactus.wasm` returns `200 OK` with `Content-Type: application/wasm`.
- [x] 1.3 Add `/models` proxy entry to `web/apps/client-app/vite.config.ts` and verify local dev server proxies `/models/stt/...` without CORS errors.

## 2. Domain Layer (`@aispeaking/domain`)

- [x] 2.1 Extend `SttEngine` in `web/packages/domain/src/models/stt.ts` to `'APP' | 'BROWSER' | 'ON_DEVICE'`, update `parseSttEngine` / `serializeSttEngine` (defaulting to `'ON_DEVICE'` when unset on web), add `OnDeviceSttDownloadState` types, and update `web/packages/domain/src/__tests__/chatSttTtsUseCases.test.ts` to pass `pnpm --dir web --filter @aispeaking/domain test`.

## 3. On-Device Cactus Worker & Repository (`@aispeaking/api`)

- [x] 3.1 Implement `web/packages/api-client/src/stt/cactusStt.worker.ts` (Cache API fetch with streaming download progress, `createCactus({ wasmBinary })`, `_cactus_load`, 1-second chunked `_cactus_stream_transcribe_process`, `_cactus_stream_transcribe_stop`, and error reporting).
- [x] 3.2 Implement `OnDeviceSttClient` (`SttSession` adapter over the Web Worker) and wire `SttRepositoryImpl` in `web/packages/api-client/src/repositories/sttRepositoryImpl.ts` to route `ON_DEVICE` sessions with automatic fallback to `APP` on worker/Cache API initialization failure, plus unit tests in `web/packages/api-client/src/__tests__/` passing `pnpm --dir web --filter @aispeaking/api test`.

## 4. Chat Recorder, Controller & Settings UI (`@aispeaking/feature-chat`)

- [x] 4.1 Update `WebSpeechRecorder.ts` to expose optional `onFloatSamples?: (samples: Float32Array) => void` alongside `onAudioChunk` (preserving RMS VAD and 5s silence timeout) and add unit coverage in `web/packages/features/chat/src/__tests__/`.
- [x] 4.2 Update `useChatController.ts` and `ChatContract.ts` to support `'ON_DEVICE'` (including download progress state, keyword biasing from stage context, and automatic fallback to `'APP'` on init error) and update `ChatSettingsSheet` to offer all three engines (`مدل آفلاین دستگاه (Whistle)`، `سرویس هوشمند سرور`، `مرورگر`), passing `pnpm --dir web --filter @aispeaking/feature-chat test`.
- [x] 4.3 Add `isOnDeviceSttCached()` check in `OnDeviceSttClient` and implement `OnDeviceModelDownloadDialog` (`GameModal` with simple non-technical Persian copy, English row with right-aligned circular progress ring + size `~18 MB`, linear progress bar, start download button, and "use server instead" fallback) triggered on Chat entry when `ON_DEVICE` is selected and not yet cached.

## 5. End-to-End Verification & Deploy

- [x] 5.1 Run full static and build checks (`pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build`) with zero errors.
- [x] 5.2 Build and deploy `web/apps/client-app/dist/` to `staging.aispeaking.ir/app/` and verify in Playwright (desktop `1280x900` & mobile `390x844`, dark & light themes) that Chat loads Whistle from `/models/stt/`, caches it in Cache API, displays zero `console.error`/`pageerror`, and supports switching between `ON_DEVICE`, `APP`, and `BROWSER`.
