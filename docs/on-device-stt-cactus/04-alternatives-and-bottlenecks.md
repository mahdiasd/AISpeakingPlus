# 04 — Bottlenecks, Risks & Alternative On-Device Web STT Options

## 1. Bottlenecks & Risks of Cactus Whistle for AISpeakingPlus

Before committing to Cactus Whistle as the primary STT engine, evaluate these 5 concrete bottlenecks:

### A. Non-Native (Iranian/Persian) English Accent Accuracy (Critical Risk)
- Whistle is an ultra-compact **16.9 MB** model trained across **7 languages** (`en, de, fr, es, it, nl, pl`).
- Published WER benchmarks show:
  - **Strong on clean native read speech:** LibriSpeech `test-clean` = **4.31%** WER (beats Whisper base's 4.90%).
  - **Degrades on diverse accents & spontaneous speech:** Earnings-22 = **19.01%** WER; AMI meetings = **26.07%** WER.
- **Impact on AISpeakingPlus:** Our users are Persian-speaking learners practicing English speaking — they have non-native accents, hesitations, and grammar/pronunciation errors. A tiny 16.9 MB multilingual model may misrecognize accented words or over-normalize them.
- **Required Mitigation:** Record 20–30 real Iranian learner audio clips (short & long turns) and A/B test Whistle's WER against our current server `sherpa-onnx` (`streaming-zipformer-en-2023-06-21`) and **Moonshine** before switching the default!

### B. No Official npm / TypeScript / React / WebWorker SDK
- `cactus-compute` is primarily a Python/CLI ecosystem (`pip install cactus-compute`).
- For Web, they only publish raw Emscripten artifacts (`cactus.js` + `cactus.wasm` + `cactus.h`).
- **Impact:** We must write and maintain our own TypeScript WASM bridge, heap memory management (`_malloc`/`_free`/`HEAPF32`), Web Worker message protocol, and Cache API loader. Future engine upgrades (`4.2.2` → `4.3.x+`) require checking `cactus.h` for ABI changes.

### C. Single-Threaded WASM CPU Speed on Low-End Mobile Devices
- `cactus.wasm` is single-threaded (no WebGPU, no WASM pthreads).
- On modern Apple Silicon / flagship phones, Whistle is very fast. On budget/older Android phones (e.g., 4-year-old mid-range Android Chrome), running streaming inference every 1 second on a single WASM thread could occasionally exceed `1000 ms` (`pass_ms > 1000`), causing partial results to lag behind speech.

### D. No Built-in Voice Activity Detection (VAD)
- Whistle decodes whatever PCM audio is fed to it (silence can cause extra compute or occasional hallucinations).
- **Mitigation:** Reuse `WebSpeechRecorder.ts`'s existing RMS VAD (`VOICE_RMS_THRESHOLD = 0.003` and 5s silence timeout) so silent frames are gated before reaching the worker.

### E. Memory Lifecycle Verification
- Verify in browser DevTools (`performance.memory` / Safari Web Inspector) whether `cactus_load(ptr, len)` copies the 16.9 MB `.cact` buffer into internal C++ structures or keeps a pointer into WASM heap. Also verify peak RAM on iOS Safari (target < 150 MB total tab memory; Cactus + Whistle is ~60–100 MB, which is safe).

---

## 2. Comparison with Other On-Device Web STT Options

| Engine / Model | Download Size | Runtime / API | Acceleration | English Accuracy (Non-Native) | iOS Safari Support | Streaming | Verdict for AISpeakingPlus |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cactus Whistle** (`v4.2.2` WASM) | **~18.4 MB** | Custom TS + Web Worker (`cactus.js`) | Single-thread WASM | Medium (4.3% clean, 19% diverse) — *needs testing* | **Yes** (no COOP/COEP, low RAM) | **Yes** (native C API) | **Best size & iOS compatibility**, needs accent accuracy test |
| **Moonshine Tiny / Base ONNX** (`@huggingface/transformers` v3) | **~35–75 MB** (+ ORT WASM ~15 MB) | Official npm (`@huggingface/transformers`) | **WebGPU** + WASM | **High** (English-only `moonshine-base` is very strong) | Yes (WASM fallback; WebGPU on newer iOS) | Chunked / VAD-triggered | **Best alternative** if Whistle accuracy is insufficient |
| **Whisper Tiny.en / Base.en** (`@huggingface/transformers` v3) | **~55–115 MB** | Official npm (`@huggingface/transformers`) | **WebGPU** + WASM | **High** (`base.en` handles accents well) | Risky on older iPhones (RAM ~300–600 MB) | Chunked (30s window overhead) | Too heavy for Iranian mobile data & iOS RAM |
| **Sherpa-ONNX WASM** (`streaming-zipformer-en`) | **~75–85 MB** | Official WASM build | WASM (often pthreads) | **High** (identical to our backend!) | Harder if COOP/COEP pthreads needed | **Yes** (native streaming) | Too large (~80 MB) for first-load mobile UX |
| **whisper.cpp WASM** | **~35–60 MB** | Custom Emscripten | WASM (pthreads for speed) | **High** | Slow single-thread; COOP/COEP issues | Experimental | Worse DX & heavier than Moonshine/Whistle |

---

## 3. Recommended Decision Strategy

1. **Step 1 — 1-Day Proof of Concept & Accent Benchmark:**
   - Self-host `cactus.js`, `cactus.wasm`, and `whistle.cact` on `staging.aispeaking.ir/models/stt/`.
   - Build a minimal Web Worker test page and test **20–30 real Persian-accented English recordings** from AISpeakingPlus users, comparing **Whistle** vs **Moonshine Base ONNX** vs **Server Sherpa-ONNX**.
2. **Step 2 — Pick Based on Benchmark:**
   - **If Whistle WER is acceptable (< 10–12% on our learners):** Ship **Cactus Whistle** as the default on-device STT (18.4 MB download, works everywhere including iOS Safari, native streaming, keyword biasing).
   - **If Whistle misses too many learner words:** Use **`@huggingface/transformers` + `onnx-community/moonshine-base-ONNX`** (self-hosted ONNX files on our server, ~60 MB, WebGPU + WASM, official npm package, much stronger English accent robustness).
3. **Always keep Server STT (`APP` WebSocket) as fallback** for users who decline local download or use unsupported/very low-RAM browsers.
