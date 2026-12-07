# On-Device Speech-to-Text (STT) — Cactus & Whistle Evaluation & Integration Guide

This directory documents how to run **on-device Speech-to-Text (STT)** in the AISpeakingPlus React web client (`web/apps/client-app`, `web/packages/features/chat`) using **[cactus-compute/cactus](https://github.com/cactus-compute/cactus)** and its **Whistle** speech model, as well as bottlenecks, self-hosting on our own server, and alternative on-device Web STT options.

> **Verified Against:**
> - Repository: `cactus-compute/cactus` tag **`v4.3.1`**
> - Engine Runtime (WASM): **`v4.2.2`** (`Cactus-Compute/cactus`, revision `7a7cdaecce37d83bea9060a1b8be81daba02c00c`)
> - Speech Model: **`whistle.cact`** (`Cactus-Compute/whistle`, revision `88cb00eeb8928ddbcd410b491584f938ba030b07`, `16,919,407` bytes)
> - License: **Apache 2.0** (both engine binaries and model weights)

---

## Document Index

1. **[01-cactus-whistle-architecture.md](./01-cactus-whistle-architecture.md)**
   Exact WASM runtime artifacts, sizes, SHA-256 checksums, C ABI (`cactus.h`), Emscripten JS glue (`cactus.js`), memory marshaling, and JSON output schemas for batch and streaming transcription.
2. **[02-react-web-integration.md](./02-react-web-integration.md)**
   Clean Architecture integration plan for `web/packages/domain`, `web/packages/features/chat`, and `WebSpeechRecorder.ts`, including Web Worker isolation, Cache API persistence, keyword biasing per chat stage, and TypeScript reference code.
3. **[03-self-hosting-nginx.md](./03-self-hosting-nginx.md)**
   How to host `cactus.js`, `cactus.wasm`, and `whistle.cact` directly on our own server (`193.93.169.198` / `aispeaking.ir`) behind Nginx so Iranian users bypass HuggingFace filtering/throttling and get high-speed downloads.
4. **[04-alternatives-and-bottlenecks.md](./04-alternatives-and-bottlenecks.md)**
   Critical bottlenecks (non-native accent WER, single-threaded WASM CPU load, no official npm package) and head-to-head comparison with **Moonshine ONNX**, **Transformers.js + Whisper**, **Sherpa-ONNX WASM**, and **whisper.cpp WASM**.

---

## Executive Summary (TL;DR)

| Criterion | Cactus + Whistle (`v4.3.1` / `4.2.2`) | Verdict |
| :--- | :--- | :--- |
| **Total Download Size** | **~18.4 MB** (`1.41 MB` WASM + `62 KB` JS + `16.92 MB` model) | Best-in-class for mobile web / PWA |
| **Browser Compatibility** | Single-threaded WASM — **no `SharedArrayBuffer` / COOP / COEP** needed | Works on iOS Safari, Android Chrome, Desktop |
| **Self-Hosting on Our Server** | **Apache 2.0** license, static files only (`cactus.js`, `cactus.wasm`, `whistle.cact`) | Fully supported, recommended for Iranian users |
| **Streaming Support** | Native (`cactus_stream_transcribe_process` / `_stop`) + Batch (`cactus_transcribe`) | Matches current chat UX |
| **Official React/npm SDK** | **None** (Python/CLI is primary; Web is raw Emscripten `cactus.js`) | Requires ~150 lines of custom TS + Web Worker |
| **Main Risk for AISpeakingPlus** | **Non-native (Persian-accented) English WER** on a 16.9 MB 7-language model | **Must A/B test** with real learner audio before replacing server STT |
