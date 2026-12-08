/**
 * Dedicated Web Worker for on-device Cactus Whistle speech-to-text inference.
 *
 * Keeps single-threaded Emscripten WASM decoding off the React main thread so
 * 60fps UI animations and audio capture never stall. Assets are fetched from
 * same-origin `/models/stt/` and persisted in the browser Cache API.
 */

interface CactusModule {
  readonly HEAPU8: Uint8Array;
  readonly HEAPF32: Float32Array;
  _malloc(size: number): number;
  _free(ptr: number): void;
  UTF8ToString(ptr: number): string;
  _cactus_load(ptr: number, len: bigint): number;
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

type WorkerInMessage =
  | { readonly type: 'init'; readonly baseUrl: string }
  | {
      readonly type: 'audio';
      readonly samples: Float32Array;
      readonly language?: string;
      readonly keywords?: string | null;
    }
  | {
      readonly type: 'stop';
      readonly language?: string;
      readonly keywords?: string | null;
    }
  | { readonly type: 'reset' };

const CACHE_NAME = 'aispeaking-stt-cactus-v4.2.2';
const CACTUS_VERSION_PATH = 'cactus/v4.2.2';
const WHISTLE_VERSION_PATH = 'whistle/v1';
const CHUNK_SAMPLES = 16000; // 1 second @ 16 kHz mono
const OUT_BUFFER_BYTES = 256 * 1024;

let cactus: CactusModule | null = null;
let outPtr = 0;
let weightsPtr = 0;
let pcmAccum = new Float32Array(0);
let initPromise: Promise<void> | null = null;

function post(message: Record<string, unknown>): void {
  (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(message);
}

async function fetchWithCache(
  url: string,
  onProgress?: (loadedBytes: number, totalBytes: number) => void,
): Promise<ArrayBuffer> {
  if (typeof caches === 'undefined') {
    throw new Error('Cache API is unavailable in this browser context');
  }
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(url);
  if (cached) {
    return cached.arrayBuffer();
  }

  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error(`Model fetch failed (${response.status}): ${url}`);
  }

  const totalBytes = Number(response.headers.get('Content-Length') ?? 0);
  if (!response.body || !onProgress) {
    const buffer = await response.clone().arrayBuffer();
    await cache.put(url, response);
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loadedBytes += value.byteLength;
    onProgress(loadedBytes, totalBytes);
  }

  const merged = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  await cache.put(
    url,
    new Response(merged.buffer, {
      headers: {
        'Content-Type':
          response.headers.get('Content-Type') ?? 'application/octet-stream',
      },
    }),
  );

  return merged.buffer;
}

function allocCString(mod: CactusModule, value: string | null | undefined): number {
  if (!value) return 0;
  const encoded = new TextEncoder().encode(`${value}\0`);
  const ptr = mod._malloc(encoded.length);
  mod.HEAPU8.set(encoded, ptr);
  return ptr;
}

function readJsonOutput(mod: CactusModule, ptr: number): Record<string, unknown> {
  const raw = mod.UTF8ToString(ptr);
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function lastCactusError(mod: CactusModule, fallback: string): string {
  const ptr = mod._cactus_last_error();
  return (ptr ? mod.UTF8ToString(ptr) : '') || fallback;
}

async function ensureInitialized(baseUrl: string): Promise<void> {
  if (cactus) {
    post({ type: 'ready' });
    return;
  }
  if (initPromise) {
    await initPromise;
    post({ type: 'ready' });
    return;
  }

  initPromise = (async () => {
    const normalizedBase = baseUrl.replace(/\/+$/, '');
    const jsBuffer = await fetchWithCache(
      `${normalizedBase}/${CACTUS_VERSION_PATH}/cactus.js`,
    );
    const jsCode = new TextDecoder().decode(jsBuffer);
    const createCactusFactory = (new Function(
      `${jsCode}\nreturn createCactus;`,
    ) as () => typeof createCactus)();

    const wasmBinary = await fetchWithCache(
      `${normalizedBase}/${CACTUS_VERSION_PATH}/cactus.wasm`,
    );
    const mod = await createCactusFactory({ wasmBinary });

    const whistleUrl = `${normalizedBase}/${WHISTLE_VERSION_PATH}/whistle.cact`;
    const weightsBuffer = await fetchWithCache(
      whistleUrl,
      (loadedBytes, totalBytes) => {
        post({ type: 'download-progress', loadedBytes, totalBytes });
      },
    );

    const weightsBytes = new Uint8Array(weightsBuffer);
    weightsPtr = mod._malloc(weightsBytes.byteLength);
    mod.HEAPU8.set(weightsBytes, weightsPtr);

    const loadCode = mod._cactus_load(weightsPtr, BigInt(weightsBytes.byteLength));
    if (loadCode < 0) {
      mod._free(weightsPtr);
      weightsPtr = 0;
      const cache = await caches.open(CACHE_NAME);
      await cache.delete(whistleUrl);
      throw new Error(lastCactusError(mod, 'cactus_load failed'));
    }

    outPtr = mod._malloc(OUT_BUFFER_BYTES);
    cactus = mod;
  })();

  try {
    await initPromise;
    post({ type: 'ready' });
  } catch (error) {
    initPromise = null;
    throw error;
  }
}

function runStreamChunk(
  mod: CactusModule,
  slice: Float32Array,
  language: string,
  keywords: string | null,
): { committed: string; pending: string } {
  const pcmPtr = mod._malloc(slice.byteLength);
  mod.HEAPF32.set(slice, pcmPtr >> 2);
  const langPtr = allocCString(mod, language);
  const kwPtr = allocCString(mod, keywords);

  try {
    const code = mod._cactus_stream_transcribe_process(
      pcmPtr,
      slice.length,
      langPtr,
      kwPtr,
      outPtr,
      OUT_BUFFER_BYTES,
    );
    if (code < 0) {
      throw new Error(lastCactusError(mod, 'cactus_stream_transcribe_process failed'));
    }
    const parsed = readJsonOutput(mod, outPtr);
    return {
      committed: typeof parsed.text === 'string' ? parsed.text : '',
      pending: typeof parsed.pending === 'string' ? parsed.pending : '',
    };
  } finally {
    mod._free(pcmPtr);
    if (langPtr) mod._free(langPtr);
    if (kwPtr) mod._free(kwPtr);
  }
}

function handleAudio(
  samples: Float32Array,
  language: string,
  keywords: string | null,
): void {
  if (!cactus || samples.length === 0) return;

  const merged = new Float32Array(pcmAccum.length + samples.length);
  merged.set(pcmAccum, 0);
  merged.set(samples, pcmAccum.length);
  pcmAccum = merged;

  while (pcmAccum.length >= CHUNK_SAMPLES) {
    const slice = pcmAccum.subarray(0, CHUNK_SAMPLES);
    pcmAccum = pcmAccum.subarray(CHUNK_SAMPLES);
    const result = runStreamChunk(cactus, slice, language, keywords);
    post({
      type: 'chunk',
      committed: result.committed,
      pending: result.pending,
    });
  }
}

function handleStop(language: string, keywords: string | null): void {
  if (!cactus) {
    post({ type: 'final', committed: '' });
    return;
  }

  let preFlushedText = '';
  if (pcmAccum.length > 0) {
    const tail = pcmAccum;
    pcmAccum = new Float32Array(0);
    const tailRes = runStreamChunk(cactus, tail, language, keywords);
    preFlushedText = tailRes.committed;
  }

  const stopCode = cactus._cactus_stream_transcribe_stop(outPtr, OUT_BUFFER_BYTES);
  if (stopCode < 0) {
    throw new Error(lastCactusError(cactus, 'cactus_stream_transcribe_stop failed'));
  }
  const parsed = readJsonOutput(cactus, outPtr);
  const tailText = typeof parsed.text === 'string' ? parsed.text : '';
  const combined = [preFlushedText.trim(), tailText.trim()]
    .filter(Boolean)
    .join(' ');
  post({ type: 'final', committed: combined });
}

self.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;
  try {
    switch (msg.type) {
      case 'init':
        await ensureInitialized(msg.baseUrl);
        break;
      case 'audio':
        handleAudio(
          msg.samples,
          msg.language ?? 'en',
          msg.keywords ?? null,
        );
        break;
      case 'stop':
        handleStop(msg.language ?? 'en', msg.keywords ?? null);
        break;
      case 'reset':
        pcmAccum = new Float32Array(0);
        break;
    }
  } catch (error) {
    post({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
