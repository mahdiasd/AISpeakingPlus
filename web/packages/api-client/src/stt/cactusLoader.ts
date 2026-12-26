/**
 * Integrity-checked loading of the self-hosted Cactus runtime.
 *
 * The runtime script is executed inside the STT worker, so it must be exactly the build we shipped
 * against. Both executable assets (`cactus.js`, `cactus.wasm`) are verified against pinned SHA-256
 * digests before use, and the script is loaded through a Blob module URL instead of `new Function`
 * so the page never needs `'unsafe-eval'` in its CSP (only `blob:` scripts and `wasm-unsafe-eval`).
 *
 * The digests belong to the versioned path (`cactus/v4.2.2`): bump them together with that path.
 */
export const CACTUS_VERSION_PATH = 'cactus/v4.2.2';

export const CACTUS_ASSET_SHA256: Readonly<Record<'cactus.js' | 'cactus.wasm', string>> = {
  'cactus.js': '5c86183d227d5a4a82f7cc80079fff3d85543841c7086a357953218a4a7f0912',
  'cactus.wasm': '97e7cd983709da956bd9a9baf53ca452d4c82c78a128ca04ec5676310e554b39',
};

export class IntegrityError extends Error {
  constructor(
    readonly asset: string,
    readonly actual: string,
  ) {
    super(`Integrity check failed for ${asset} (sha256 ${actual.slice(0, 12)}…)`);
    this.name = 'IntegrityError';
  }
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Throws {@link IntegrityError} unless `buffer` hashes to the pinned digest of `asset`. */
export async function assertCactusAssetIntegrity(
  asset: keyof typeof CACTUS_ASSET_SHA256,
  buffer: ArrayBuffer,
): Promise<void> {
  const actual = await sha256Hex(buffer);
  if (actual !== CACTUS_ASSET_SHA256[asset]) throw new IntegrityError(asset, actual);
}

/**
 * Turns the classic Emscripten script (`var createCactus=…`) into an ES module source so it can be
 * imported from a Blob URL. Module scope keeps `createCactus` private and the default export hands it out.
 */
export function toModuleSource(classicScript: string): string {
  return `${classicScript}\n;export default createCactus;\n`;
}

export async function loadCactusFactory<T>(verifiedScript: ArrayBuffer): Promise<T> {
  const source = toModuleSource(new TextDecoder().decode(verifiedScript));
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    const module = (await import(/* @vite-ignore */ url)) as { default: T };
    return module.default;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Appends a deterministic `?cors=1` query param when fetching STT assets cross-origin
 * (e.g. Capacitor WebView on `https://localhost` fetching from `https://aispeaking.ir`).
 * This bypasses stale immutable CDN entries cached without `Access-Control-Allow-Origin`
 * while letting the CDN cache the new CORS-enabled response for subsequent clients.
 */
export function buildSttNetworkFetchUrl(
  url: string,
  currentOrigin: string | undefined = typeof self !== 'undefined' ? self.location?.origin : undefined,
): string {
  if (!currentOrigin) return url;
  try {
    const parsed = new URL(url, currentOrigin);
    if (parsed.origin === currentOrigin) return url;
    if (!parsed.searchParams.has('cors')) {
      parsed.searchParams.set('cors', '1');
    }
    return parsed.toString();
  } catch {
    return url;
  }
}
