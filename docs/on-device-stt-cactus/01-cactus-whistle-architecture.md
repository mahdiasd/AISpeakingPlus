# 01 — Cactus & Whistle WASM Architecture and API Reference

## 1. Pinned Versions & Artifacts

From `cactus-compute/cactus` (`v4.3.1`, `cactus/agent/fetch.py`) and `Cactus-Compute/cactus` (`releases/4.2.2/manifest.json`):

| Artifact | Source Repo / Path | Exact Size | SHA-256 |
| :--- | :--- | :--- | :--- |
| `cactus.js` | `Cactus-Compute/cactus` → `releases/4.2.2/wasm/cactus.js` | `62,319` bytes (~61 KB) | Check `releases/4.2.2/manifest.json` |
| `cactus.wasm` | `Cactus-Compute/cactus` → `releases/4.2.2/wasm/cactus.wasm` | `1,409,412` bytes (~1.34 MiB) | Check `releases/4.2.2/manifest.json` |
| `cactus.h` | `Cactus-Compute/cactus` → `releases/4.2.2/wasm/cactus.h` | `1,878` bytes | Reference header only |
| `whistle.cact` | `Cactus-Compute/whistle` → `whistle.cact` | `16,919,407` bytes (~16.1 MiB) | `b6e02f048568ac5d01a2042556c658061e699acbc0aa2a1439f52f3d461dffeb` |

- **Total uncompressed payload:** ~18.39 MB.
- **License:** Apache 2.0 (commercial use, modification, and self-hosting permitted).
- **WASI Component (optional):** `releases/4.2.2/wasm-component/` also ships `cactus.component.wasm` + `cactus.wit` for WASI Preview 2 runtimes (e.g., server/edge workers), not needed for browser React.

---

## 2. Browser Runtime Characteristics (`cactus.js`)

Inspecting `releases/4.2.2/wasm/cactus.js` reveals critical runtime properties:

1. **Single-Threaded Emscripten Build:**
   - Does **not** use `PThread` or `SharedArrayBuffer`.
   - Does **not** require `Cross-Origin-Opener-Policy: same-origin` or `Cross-Origin-Embedder-Policy: require-corp` HTTP headers.
   - Safe to deploy inside `/app/` without breaking third-party iframes, payment redirects (Zarinpal), or iOS Safari.
2. **Module Factory:**
   - Exposes `createCactus(moduleArg?)` (UMD/IIFE: works as global in a Web Worker via `importScripts`, or CommonJS `module.exports = createCactus`).
   - Supports passing pre-fetched `wasmBinary: ArrayBuffer` in `moduleArg` so you can load `cactus.wasm` from Cache API / IndexedDB instead of letting Emscripten re-fetch it.
3. **Environment Detection:**
   - Explicitly supports `ENVIRONMENT_IS_WEB` (`globalThis.window`) and `ENVIRONMENT_IS_WORKER` (`globalThis.WorkerGlobalScope`).
   - Always run inside a **Web Worker** (`WorkerGlobalScope`) so inference does not block React rendering or CSS/WebGL animations.

---

## 3. C ABI (`cactus.h`) & Exported WASM Symbols

`cactus.js` exports the following functions on the initialized `Module` object (callable directly via `Module._<name>` or `Module.ccall` / `Module.cwrap`):

### Lifecycle & Diagnostics

```c
// Load model weights (.cact) from memory buffer. Returns >= 0 on success, < 0 on error.
int cactus_load(const unsigned char* cact, unsigned long long n);

// Bitmask of loaded capabilities: CACTUS_TEXT (1) | CACTUS_SPEECH (2) | CACTUS_VISION (4)
int cactus_models(void);

// Returns UTF-8 pointer to last error message.
const char* cactus_last_error(void);

// Set thread count (no-op or 1 in single-threaded WASM).
void cactus_set_threads(int threads);
```

### Batch Speech-to-Text (`cactus_transcribe`)

```c
// Audio must be 16 kHz mono float32 samples normalized to [-1.0, 1.0].
// Returns >= 0 on success, < 0 on error. JSON result written to `out`.
int cactus_transcribe(
    const float* pcm,
    int samples,
    const char* language,      // e.g. "en" or NULL for auto-detect
    const char* keywords,      // comma-separated or NULL (keyword biasing)
    int word_timestamps,       // 1 or 0
    char* out,
    int out_capacity
);
```

### Streaming Speech-to-Text (`cactus_stream_transcribe_*`)

```c
// Feed ~1 second chunks (16,000 float32 samples at 16 kHz) incrementally.
// Returns >= 0 on success, < 0 on error. JSON result written to `out`.
int cactus_stream_transcribe_process(
    const float* pcm,
    int samples,
    const char* language,
    const char* keywords,
    char* out,
    int out_capacity
);

// Flush remaining audio tail and finalize stream.
int cactus_stream_transcribe_stop(
    char* out,
    int out_capacity
);
```

### Memory Management Helpers Exported by `cactus.js`

- `Module._malloc(bytes)` / `Module._free(ptr)`
- `Module.HEAPU8` (`Uint8Array` view of WASM memory)
- `Module.HEAPF32` (`Float32Array` view of WASM memory)
- `Module.UTF8ToString(ptr)`
- `Module.ccall(ident, returnType, argTypes, args)`

---

## 4. Whistle Model Capabilities & Constraints

- **Supported Languages (7):** `en`, `de`, `fr`, `es`, `it`, `nl`, `pl`. (Persian/Farsi `fa` is **not** supported; English `en` is supported and is what AISpeakingPlus needs.)
- **Input Audio Format:** **16,000 Hz, mono, `Float32` in `[-1.0, 1.0]`**.
- **Output Buffer Sizing:** Whistle reference wrapper (`cactus/agent/whistle.py`) allocates `OUTPUT_BYTES_PER_SECOND = 4096` bytes per second of audio (minimum `256 KB` / `1 << 18` buffer recommended).
- **Batch Window:** Optimal up to 30 seconds per pass; streaming (`cactus_stream_transcribe_process`) supports arbitrary duration by committing segments per chunk.
- **Keyword Biasing:** Passing `keywords` biases decoding toward expected words/phrases (useful for stage-specific English vocabulary in AISpeakingPlus).

### JSON Output Shapes

#### Batch (`cactus_transcribe`)
```json
{
  "text": "Hello, I would like to order a coffee.",
  "language": "en",
  "ttft_ms": 14.2,
  "decode_tps": 850.0,
  "words": [
    { "word": "Hello,", "start": 0.12, "end": 0.45, "probability": 0.96 }
  ]
}
```
*(Note: `words` is only included when `word_timestamps = 1`.)*

#### Streaming (`cactus_stream_transcribe_process` / `_stop`)
```json
{
  "text": "committed text for this chunk",
  "pending": "unconfirmed tail words",
  "language": "en",
  "received": 3.0,
  "pass_ms": 42.5,
  "words": []
}
```
- `text`: Newly committed text from this chunk (append to finalized transcript).
- `pending`: Unconfirmed hypothesis for the trailing audio (render as live partial transcript, overwritten on next chunk).
- On `cactus_stream_transcribe_stop`, the remaining tail is committed into `text`.
