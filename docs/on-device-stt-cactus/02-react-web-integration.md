# 02 — React Web & AISpeakingPlus Integration Guide

This guide maps Cactus Whistle directly onto the AISpeakingPlus React monorepo (`web/`).

---

## 1. How It Fits Existing AISpeakingPlus Architecture

Currently in `web/`:
- **Domain (`web/packages/domain/src/models/stt.ts`):**
  - `SttEngine = 'APP' | 'BROWSER'`
  - `SttStreamEvent = ready | partial | final | error | disconnected`
- **Audio Capture (`web/packages/features/chat/src/audio/WebSpeechRecorder.ts`):**
  - Already captures microphone via `getUserMedia` + `AudioContext`, downsamples in software to **16,000 Hz mono `Float32Array`**, computes RMS VAD (`VOICE_RMS_THRESHOLD = 0.003`), and converts to PCM16 for the server WebSocket.
  - **Key Advantage:** Cactus Whistle expects **16,000 Hz mono `Float32Array` in `[-1, 1]`**, which `WebSpeechRecorder` already produces *before* calling `floatToPcm16(...)`!

### Clean Architecture Placement
Following `AGENTS.md` rules (no React/DOM in `domain`, no cross-feature imports):
1. **`web/packages/domain/src/models/stt.ts`:**
   - Extend `SttEngine` to `'APP' | 'BROWSER' | 'ON_DEVICE'` (or keep `'APP'` as configurable between server WS and on-device).
   - Add `OnDeviceSttDownloadState` (`idle | downloading | ready | error`, `progressBytes`, `totalBytes`) if exposing model download progress in UI.
2. **`web/packages/api-client` (or a new dedicated package `@aispeaking/stt-local`):**
   - Implement `SttRepository` / `SttSession` backed by a **Web Worker** running `cactus.js` + `cactus.wasm` + `whistle.cact`.
   - Because `SttRepository.connect()` already returns an async iterable `events: AsyncIterable<SttStreamEvent>` and accepts `sendAudioFrame`, the chat controller (`useChatController.ts`) only needs minimal changes!
3. **`web/packages/features/chat/src/audio/WebSpeechRecorder.ts`:**
   - Add an optional `onFloatSamples?: (samples: Float32Array) => void` callback in `start(...)` so on-device STT receives `Float32Array` directly without pointless `Float32 -> PCM16 -> Float32` conversion.

---

## 2. Mandatory Web Worker Pattern

> [!IMPORTANT]
> Never load or run `cactus.wasm` on the React main thread. Single-threaded WASM inference blocks the event loop while decoding, which freezes UI animations, waveform meters, and scrolling.

### Worker Responsibilities (`cactusStt.worker.ts`)
1. Fetch `cactus.js`, `cactus.wasm`, and `whistle.cact` from self-hosted URLs (e.g., `/models/stt/cactus/v4.2.2/...` and `/models/stt/whistle/whistle.cact`).
2. Cache all three in the browser **Cache API** (`caches.open('aispeaking-stt-cactus-4.2.2')`) with streaming progress reporting (`ReadableStream`) so the ~18.4 MB download happens **only once**.
3. Initialize `createCactus({ wasmBinary })`, allocate WASM heap for `whistle.cact`, call `_cactus_load(ptr, byteLength)`, and free the temporary weights buffer (`_free(ptr)` — note: verify whether `cactus_load` copies weights internally or borrows the pointer; if it borrows, keep `weightsPtr` alive until unload! Test this explicitly during implementation).
4. Buffer incoming `Float32Array` audio chunks (~1 second = `16,000` samples) and call `_cactus_stream_transcribe_process(...)` on each chunk, posting `{ type: 'partial', text, committed }` back to the main thread.
5. On stop, call `_cactus_stream_transcribe_stop(...)` and post `{ type: 'final', text }`.

---

## 3. Reference Worker Implementation (TypeScript)

```typescript
// web/packages/stt-local/src/cactusStt.worker.ts

interface CactusModule {
  HEAPU8: Uint8Array;
  HEAPF32: Float32Array;
  _malloc(size: number): number;
  _free(ptr: number): void;
  UTF8ToString(ptr: number): string;
  ccall(
    ident: string,
    returnType: string | null,
    argTypes: string[],
    args: unknown[],
  ): unknown;
  _cactus_load(ptr: number, len: number): number;
  _cactus_last_error(): number;
  _cactus_stream_transcribe_process(
    pcmPtr: number,
    samples: number,
    langPtr: number,
    keywordsPtr: number,
    outPtr: number,
    outCap: number,
  ): number;
  _cactus_stream_transcribe_stop(outPtr: number, outCap: number): number;
}

declare function createCactus(arg?: { wasmBinary?: ArrayBuffer }): Promise<CactusModule>;

const CACHE_NAME = 'aispeaking-stt-cactus-v4.2.2';
const OUT_BUFFER_BYTES = 256 * 1024; // 256 KB

let cactus: CactusModule | null = null;
let outPtr = 0;
let pcmAccum = new Float32Array(0);
const CHUNK_SAMPLES = 16000; // 1 second @ 16 kHz

async function fetchWithCache(
  url: string,
  onProgress?: (loaded: number, total: number) => void,
): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(url);
  if (cached) {
    return cached.arrayBuffer();
  }

  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);

  const total = Number(res.headers.get('Content-Length') ?? 0);
  if (!res.body || !onProgress) {
    const buf = await res.clone().arrayBuffer();
    await cache.put(url, res);
    return buf;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress(loaded, total);
  }

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }

  await cache.put(
    url,
    new Response(merged.buffer, {
      headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'application/octet-stream' },
    }),
  );
  return merged.buffer;
}

function allocCString(mod: CactusModule, value: string | null): number {
  if (!value) return 0;
  const encoded = new TextEncoder().encode(value + '\0');
  const ptr = mod._malloc(encoded.length);
  mod.HEAPU8.set(encoded, ptr);
  return ptr;
}

function readOutJson(mod: CactusModule, ptr: number): Record<string, unknown> {
  const str = mod.UTF8ToString(ptr);
  return JSON.parse(str) as Record<string, unknown>;
}

async function initEngine(baseUrl: string) {
  const jsBuf = await fetchWithCache(`${baseUrl}/cactus/v4.2.2/cactus.js`);
  const jsText = new TextDecoder().decode(jsBuf);
  const blobUrl = URL.createObjectURL(new Blob([jsText], { type: 'text/javascript' }));
  importScripts(blobUrl);
  URL.revokeObjectURL(blobUrl);

  const wasmBinary = await fetchWithCache(`${baseUrl}/cactus/v4.2.2/cactus.wasm`);
  cactus = await createCactus({ wasmBinary });

  const weightsBuf = await fetchWithCache(`${baseUrl}/whistle/whistle.cact`, (loaded, total) => {
    self.postMessage({ type: 'download-progress', loaded, total });
  });

  const weightsBytes = new Uint8Array(weightsBuf);
  const weightsPtr = cactus._malloc(weightsBytes.byteLength);
  cactus.HEAPU8.set(weightsBytes, weightsPtr);

  const rc = cactus._cactus_load(weightsPtr, weightsBytes.byteLength);
  if (rc < 0) {
    const errPtr = cactus._cactus_last_error();
    throw new Error(cactus.UTF8ToString(errPtr) || 'cactus_load failed');
  }
  // Keep weightsPtr allocated unless verified that cactus_load copies internally.
  outPtr = cactus._malloc(OUT_BUFFER_BYTES);
  self.postMessage({ type: 'ready' });
}

function processChunk(samples: Float32Array, language: string, keywords: string | null) {
  if (!cactus) return;
  const merged = new Float32Array(pcmAccum.length + samples.length);
  merged.set(pcmAccum, 0);
  merged.set(samples, pcmAccum.length);
  pcmAccum = merged;

  while (pcmAccum.length >= CHUNK_SAMPLES) {
    const slice = pcmAccum.subarray(0, CHUNK_SAMPLES);
    pcmAccum = pcmAccum.subarray(CHUNK_SAMPLES);

    const pcmPtr = cactus._malloc(slice.byteLength);
    cactus.HEAPF32.set(slice, pcmPtr >> 2);
    const langPtr = allocCString(cactus, language);
    const kwPtr = allocCString(cactus, keywords);

    try {
      const rc = cactus._cactus_stream_transcribe_process(
        pcmPtr,
        slice.length,
        langPtr,
        kwPtr,
        outPtr,
        OUT_BUFFER_BYTES,
      );
      if (rc < 0) {
        throw new Error(cactus.UTF8ToString(cactus._cactus_last_error()));
      }
      const res = readOutJson(cactus, outPtr);
      self.postMessage({
        type: 'chunk',
        committed: String(res.text ?? ''),
        pending: String(res.pending ?? ''),
      });
    } finally {
      cactus._free(pcmPtr);
      if (langPtr) cactus._free(langPtr);
      if (kwPtr) cactus._free(kwPtr);
    }
  }
}

function stopStream(language: string, keywords: string | null) {
  if (!cactus) return;
  // Flush any remaining < 1s tail samples first if non-empty
  if (pcmAccum.length > 0) {
    const tail = pcmAccum;
    pcmAccum = new Float32Array(0);
    const pcmPtr = cactus._malloc(tail.byteLength);
    cactus.HEAPF32.set(tail, pcmPtr >> 2);
    const langPtr = allocCString(cactus, language);
    const kwPtr = allocCString(cactus, keywords);
    try {
      cactus._cactus_stream_transcribe_process(
        pcmPtr,
        tail.length,
        langPtr,
        kwPtr,
        outPtr,
        OUT_BUFFER_BYTES,
      );
    } finally {
      cactus._free(pcmPtr);
      if (langPtr) cactus._free(langPtr);
      if (kwPtr) cactus._free(kwPtr);
    }
  }

  const rc = cactus._cactus_stream_transcribe_stop(outPtr, OUT_BUFFER_BYTES);
  if (rc < 0) {
    throw new Error(cactus.UTF8ToString(cactus._cactus_last_error()));
  }
  const res = readOutJson(cactus, outPtr);
  self.postMessage({ type: 'final', committed: String(res.text ?? '') });
}

self.onmessage = async (event: MessageEvent) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      await initEngine(msg.baseUrl);
    } else if (msg.type === 'audio') {
      processChunk(msg.samples as Float32Array, msg.language ?? 'en', msg.keywords ?? null);
    } else if (msg.type === 'stop') {
      stopStream(msg.language ?? 'en', msg.keywords ?? null);
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
```

---

## 4. Keyword Biasing Opportunity in AISpeakingPlus

Whistle supports a `keywords` string parameter on both `cactus_transcribe` and `cactus_stream_transcribe_process`.
In AISpeakingPlus chat stages, each stage already has:
- Stage topic / objective / vocabulary hints
- Previous AI turn words

Passing stage-relevant keywords into Whistle can noticeably improve recognition of domain-specific English words spoken with a non-native accent.

---

## 5. UX & Lifecycle Recommendations

1. **Lazy Initialization:** Do **not** download `whistle.cact` on app launch or splash screen. Only trigger download when the user opens the Chat screen (or toggles On-Device STT) and the model is not yet in Cache API.
2. **Fallback Strategy:** If Cache API is unavailable (e.g., private browsing edge cases) or WebAssembly fails to allocate, automatically fall back to the existing `APP` (server WebSocket `/api/v1/stt`) or `BROWSER` (Web Speech API) engine.
3. **Service Worker (`web/apps/client-app/public/sw.js`):** Currently `sw.js` only handles `push` and `notificationclick` events, so it will not interfere with `/models/stt/...` fetches.
