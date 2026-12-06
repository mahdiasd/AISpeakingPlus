# 03 — Self-Hosting Model & WASM Assets on Our Own Server

## 1. Can We Host the Downloadable Files on Our Own Server?

**Yes — 100% allowed and strongly recommended.**

- **Legal / Licensing:** `cactus.js`, `cactus.wasm`, and `whistle.cact` are all released under the **Apache 2.0 License**. Self-hosting static weights and runtime binaries on our own infrastructure is explicitly permitted.
- **Why Self-Hosting Matters for AISpeakingPlus:**
  - By default, Cactus downloads from `huggingface.co`, which is **slow, rate-limited, or filtered/blocked** for many users inside Iran.
  - Serving the ~18.4 MB bundle from our own server (`193.93.169.198`, e.g., `https://aispeaking.ir/models/stt/` and `https://staging.aispeaking.ir/models/stt/`) ensures **same-origin, high-speed, reliable downloads** with zero external CDN dependencies.

---

## 2. Server Directory Layout & Download Script

Place the versioned static files outside the React `dist/` folder (so `rsync --delete` on `/app/` does not wipe or re-upload 18 MB on every frontend deploy):

```text
/var/www/aispeaking.ir/html/models/stt/
├── cactus/
│   └── v4.2.2/
│       ├── cactus.js      (62,319 bytes)
│       └── cactus.wasm    (1,409,412 bytes)
└── whistle/
    └── v1/
        └── whistle.cact   (16,919,407 bytes)
```

### Download & Verify Checksums on Server

```bash
sudo mkdir -p /var/www/aispeaking.ir/html/models/stt/cactus/v4.2.2
sudo mkdir -p /var/www/aispeaking.ir/html/models/stt/whistle/v1

# Download WASM runtime (v4.2.2)
curl -fL "https://huggingface.co/Cactus-Compute/cactus/resolve/7a7cdaecce37d83bea9060a1b8be81daba02c00c/releases/4.2.2/wasm/cactus.js" \
  -o /var/www/aispeaking.ir/html/models/stt/cactus/v4.2.2/cactus.js

curl -fL "https://huggingface.co/Cactus-Compute/cactus/resolve/7a7cdaecce37d83bea9060a1b8be81daba02c00c/releases/4.2.2/wasm/cactus.wasm" \
  -o /var/www/aispeaking.ir/html/models/stt/cactus/v4.2.2/cactus.wasm

# Download Whistle weights
curl -fL "https://huggingface.co/Cactus-Compute/whistle/resolve/88cb00eeb8928ddbcd410b491584f938ba030b07/whistle.cact" \
  -o /var/www/aispeaking.ir/html/models/stt/whistle/v1/whistle.cact

# Verify Whistle SHA-256
echo "b6e02f048568ac5d01a2042556c658061e699acbc0aa2a1439f52f3d461dffeb  /var/www/aispeaking.ir/html/models/stt/whistle/v1/whistle.cact" | sha256sum -c -
```

---

## 3. Nginx Configuration (`/etc/nginx/sites-available/aispeaking.ir`)

Add a dedicated `location /models/stt/` block with:
1. **`application/wasm` MIME type** (required by `WebAssembly.instantiateStreaming`).
2. **Immutable 1-year `Cache-Control`** (safe because paths include version `v4.2.2` / `v1`).
3. **`gzip` (or `brotli` if enabled)** on `.js` and `.wasm` (shrinks `cactus.wasm` from 1.41 MB to ~550 KB).
4. **`Content-Length` preserved** so the client can show an accurate download progress bar (`0% → 100%`). Note: if `gzip` is enabled on `.cact`, some proxies strip `Content-Length` unless pre-compressed or `gzip` is skipped for `.cact` (quantized `.cact` weights are already dense and compress poorly anyway).

```nginx
location /models/stt/ {
    alias /var/www/aispeaking.ir/html/models/stt/;

    types {
        application/javascript js;
        application/wasm       wasm;
        application/octet-stream cact;
    }

    # Long-lived immutable cache (versioned paths)
    add_header Cache-Control "public, max-age=31536000, immutable" always;

    # Compress JS and WASM; keep .cact uncompressed so Content-Length is exact for progress bars
    gzip on;
    gzip_types application/javascript application/wasm;

    # Allow range requests & clean static serving
    tcp_nopush on;
    sendfile on;
}
```

Reload Nginx after editing:
```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 4. Local Vite Dev Proxy (`web/apps/client-app/vite.config.ts`)

Add `/models` to `sharedProxy` in `web/apps/client-app/vite.config.ts` so local development (`pnpm --dir web dev`) proxies `/models/stt/...` to `https://staging.aispeaking.ir`:

```typescript
'/models': {
  target: apiProxyTarget,
  changeOrigin: true,
  secure: true,
},
```

---

## 5. Bandwidth & Server Load Estimation

- Each user downloads **~18.4 MB once** (cached permanently in browser Cache API).
- Even with **1,000 new users/day** downloading simultaneously across the day, that is ~18.4 GB/day (~1.7 Mbps average) — trivial for a modern VPS/Nginx setup, and **significantly cheaper in CPU/RAM** than running `sherpa-onnx` server-side STT for all users (which currently caps at 2 concurrent sessions by default).
