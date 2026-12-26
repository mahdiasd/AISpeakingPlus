/**
 * Dedicated Web Worker for on-device Cactus Whistle speech-to-text inference.
 *
 * Keeps single-threaded Emscripten WASM decoding off the React main thread so
 * 60fps UI animations and audio capture never stall. Assets are fetched from
 * same-origin `/models/stt/` and persisted in the browser Cache API.
 */

import {
  CACTUS_VERSION_PATH,
  assertCactusAssetIntegrity,
  buildSttNetworkFetchUrl,
  loadCactusFactory,
} from './cactusLoader.js';

interface CactusModule {
  readonly HEAPU8: Uint8Array;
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
  | { readonly type: 'reset' }
  | { readonly type: 'abort-init' };

const CACHE_NAME = 'aispeaking-stt-cactus-v4.2.2';
const WHISTLE_VERSION_PATH = 'whistle/v1';
const CHUNK_SAMPLES = 16000; // 1 second @ 16 kHz mono
const OUT_BUFFER_BYTES = 256 * 1024;
const WORKER_SILENCE_RMS_THRESHOLD = 0.01;
const MIN_STOP_TAIL_SAMPLES = 3200; // 200ms @ 16 kHz

const textEncoder = new TextEncoder();

let cactus: CactusModule | null = null;
let outPtr = 0;
let weightsPtr = 0;
const pcmAccum = new Float32Array(CHUNK_SAMPLES);
let pcmAccumLen = 0;
let streamActive = false;
let initPromise: Promise<void> | null = null;
let initAbort: AbortController | null = null;

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function computeChunkRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const value = samples[i] ?? 0;
    sumSquares += value * value;
  }
  return Math.sqrt(sumSquares / samples.length);
}

function stripNonSpeechArtifacts(text: string): string {
  return text
    .replace(/\[(?:BLANK_AUDIO|SILENCE|inaudible|MUSIC|NOISE|APPLAUSE|LAUGHTER)\]/gi, ' ')
    .replace(/\((?:music|silence|inaudible|noise|applause|laughter)\)/gi, ' ')
    .replace(/[♪♫]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function post(message: Record<string, unknown>): void {
  (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(message);
}

async function fetchWithCache(
  url: string,
  onProgress?: (loadedBytes: number, totalBytes: number) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  if (typeof caches === 'undefined') {
    throw new Error('Cache API is unavailable in this browser context');
  }
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(url);
  if (cached) {
    return cached.arrayBuffer();
  }

  const networkUrl = buildSttNetworkFetchUrl(url);
  const response = await fetch(networkUrl, { credentials: 'same-origin', signal });
  if (!response.ok) {
    throw new Error(`Model fetch failed (${response.status}): ${networkUrl}`);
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
  const encoded = textEncoder.encode(`${value}\0`);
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

/** Runtime code must match the pinned build; a mismatch also evicts the poisoned cache entry. */
async function verifyOrEvict(
  asset: 'cactus.js' | 'cactus.wasm',
  url: string,
  buffer: ArrayBuffer,
): Promise<void> {
  try {
    await assertCactusAssetIntegrity(asset, buffer);
  } catch (error) {
    const cache = await caches.open(CACHE_NAME);
    await cache.delete(url);
    throw error;
  }
}

async function ensureInitialized(baseUrl: string): Promise<void> {
  if (cactus) {
    post({ type: 'ready' });
    return;
  }
  if (initPromise) {
    try {
      await initPromise;
    } catch (error) {
      if (isAbortError(error)) return;
      throw error;
    }
    post({ type: 'ready' });
    return;
  }

  const abort = new AbortController();
  initAbort = abort;
  const signal = abort.signal;
  const thisInit: Promise<void> = (async () => {
    const normalizedBase = baseUrl.replace(/\/+$/, '');
    const jsUrl = `${normalizedBase}/${CACTUS_VERSION_PATH}/cactus.js`;
    const wasmUrl = `${normalizedBase}/${CACTUS_VERSION_PATH}/cactus.wasm`;
    const jsBuffer = await fetchWithCache(jsUrl, undefined, signal);
    await verifyOrEvict('cactus.js', jsUrl, jsBuffer);
    const createCactusFactory = await loadCactusFactory<typeof createCactus>(jsBuffer);

    const wasmBinary = await fetchWithCache(wasmUrl, undefined, signal);
    await verifyOrEvict('cactus.wasm', wasmUrl, wasmBinary);
    const mod = await createCactusFactory({ wasmBinary });

    const whistleUrl = `${normalizedBase}/${WHISTLE_VERSION_PATH}/whistle.cact`;
    const weightsBuffer = await fetchWithCache(
      whistleUrl,
      (loadedBytes, totalBytes) => {
        post({ type: 'download-progress', loadedBytes, totalBytes });
      },
      signal,
    );

    const weightsBytes = new Uint8Array(weightsBuffer);
    weightsPtr = mod._malloc(weightsBytes.byteLength);
    if (weightsPtr === 0) {
      throw new Error(`wasm _malloc(${weightsBytes.byteLength}) returned 0`);
    }
    mod.HEAPU8.set(weightsBytes, weightsPtr);

    const loadCode = mod._cactus_load(weightsPtr, BigInt(weightsBytes.byteLength));
    if (loadCode < 0) {
      const detail = lastCactusError(mod, 'unknown');
      mod._free(weightsPtr);
      weightsPtr = 0;
      const cache = await caches.open(CACHE_NAME);
      await cache.delete(whistleUrl);
      throw new Error(`cactus_load failed (code=${loadCode}): ${detail}`);
    }

    outPtr = mod._malloc(OUT_BUFFER_BYTES);
    if (outPtr === 0) {
      throw new Error(`wasm _malloc(${OUT_BUFFER_BYTES}) returned 0`);
    }
    cactus = mod;
  })();
  initPromise = thisInit;

  try {
    await thisInit;
    post({ type: 'ready' });
  } catch (error) {
    // A newer init may already have replaced this one after an abort; never clobber it.
    if (initPromise === thisInit) initPromise = null;
    if (isAbortError(error) || signal.aborted) return;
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
  mod.HEAPU8.set(
    new Uint8Array(slice.buffer, slice.byteOffset, slice.byteLength),
    pcmPtr,
  );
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
      throw new Error(`cactus_stream_transcribe_process failed (code=${code}): ${lastCactusError(mod, 'unknown')}`);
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

  let offset = 0;
  while (offset < samples.length) {
    const space = CHUNK_SAMPLES - pcmAccumLen;
    const toCopy = Math.min(space, samples.length - offset);
    pcmAccum.set(samples.subarray(offset, offset + toCopy), pcmAccumLen);
    pcmAccumLen += toCopy;
    offset += toCopy;

    if (pcmAccumLen === CHUNK_SAMPLES) {
      pcmAccumLen = 0;
      if (!streamActive && computeChunkRms(pcmAccum) < WORKER_SILENCE_RMS_THRESHOLD) {
        continue;
      }
      streamActive = true;
      const result = runStreamChunk(cactus, pcmAccum, language, keywords);
      const committed = stripNonSpeechArtifacts(result.committed);
      const pending = stripNonSpeechArtifacts(result.pending);
      if (committed || pending) {
        post({
          type: 'chunk',
          committed,
          pending,
        });
      }
    }
  }
}

function handleStop(language: string, keywords: string | null): void {
  if (!cactus) {
    pcmAccumLen = 0;
    streamActive = false;
    post({ type: 'final', committed: '' });
    return;
  }

  if (!streamActive) {
    const tail = pcmAccum.subarray(0, pcmAccumLen);
    const hasSpeechTail =
      pcmAccumLen >= MIN_STOP_TAIL_SAMPLES &&
      computeChunkRms(tail) >= WORKER_SILENCE_RMS_THRESHOLD;
    if (!hasSpeechTail) {
      pcmAccumLen = 0;
      post({ type: 'final', committed: '' });
      return;
    }
  }

  let preFlushedText = '';
  if (pcmAccumLen > 0) {
    const tail = pcmAccum.subarray(0, pcmAccumLen);
    pcmAccumLen = 0;
    const tailRes = runStreamChunk(cactus, tail, language, keywords);
    preFlushedText = stripNonSpeechArtifacts(tailRes.committed);
  }

  const stopCode = cactus._cactus_stream_transcribe_stop(outPtr, OUT_BUFFER_BYTES);
  streamActive = false;
  if (stopCode < 0) {
    throw new Error(`cactus_stream_transcribe_stop failed (code=${stopCode}): ${lastCactusError(cactus, 'unknown')}`);
  }
  const parsed = readJsonOutput(cactus, outPtr);
  const tailText = stripNonSpeechArtifacts(typeof parsed.text === 'string' ? parsed.text : '');
  const combined = [preFlushedText, tailText]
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
        try {
          handleAudio(
            msg.samples,
            msg.language ?? 'en',
            msg.keywords ?? null,
          );
        } finally {
          // Lets the main thread bound how much audio is queued behind slow inference.
          post({ type: 'audio-ack', samples: msg.samples.length });
        }
        break;
      case 'stop':
        handleStop(msg.language ?? 'en', msg.keywords ?? null);
        break;
      case 'abort-init':
        // Synchronously detach so a following `init` starts clean instead of joining the aborted one.
        initAbort?.abort();
        initAbort = null;
        initPromise = null;
        break;
      case 'reset':
        pcmAccumLen = 0;
        if (cactus && streamActive) {
          try {
            cactus._cactus_stream_transcribe_stop(outPtr, OUT_BUFFER_BYTES);
          } catch {
            // ignore residual stop errors on reset
          }
          streamActive = false;
        }
        break;
    }
  } catch (error) {
    const detail = error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error);
    post({
      type: 'error',
      message: `[worker:${msg.type}] ${detail}`,
    });
  }
};
