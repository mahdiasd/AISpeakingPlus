import { describe, expect, it } from 'vitest';
import {
  CACTUS_ASSET_SHA256,
  IntegrityError,
  assertCactusAssetIntegrity,
  buildSttNetworkFetchUrl,
  sha256Hex,
  toModuleSource,
} from '../stt/cactusLoader.js';

const bytes = (text: string): ArrayBuffer => new TextEncoder().encode(text).buffer as ArrayBuffer;

describe('cactusLoader', () => {
  it('hashes with SHA-256', async () => {
    expect(await sha256Hex(bytes('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('rejects tampered runtime assets', async () => {
    await expect(assertCactusAssetIntegrity('cactus.js', bytes('alert(1)'))).rejects.toBeInstanceOf(
      IntegrityError,
    );
  });

  it('pins well-formed digests', () => {
    for (const digest of Object.values(CACTUS_ASSET_SHA256)) expect(digest).toMatch(/^[0-9a-f]{64}$/);
  });

  it('wraps the classic script into an ES module exporting the factory', () => {
    const source = toModuleSource('var createCactus=async()=>({});');
    expect(source.startsWith('var createCactus')).toBe(true);
    expect(source).toContain('export default createCactus');
  });

  describe('buildSttNetworkFetchUrl', () => {
    it('leaves relative same-origin paths unchanged', () => {
      expect(
        buildSttNetworkFetchUrl('/models/stt/cactus/v4.2.2/cactus.js', 'https://aispeaking.ir'),
      ).toBe('/models/stt/cactus/v4.2.2/cactus.js');
    });

    it('leaves absolute same-origin URLs unchanged', () => {
      expect(
        buildSttNetworkFetchUrl(
          'https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js',
          'https://aispeaking.ir',
        ),
      ).toBe('https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js');
    });

    it('appends cors=1 to cross-origin URLs', () => {
      expect(
        buildSttNetworkFetchUrl(
          'https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js',
          'https://localhost',
        ),
      ).toBe('https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js?cors=1');
    });

    it('preserves existing query params and is idempotent when cors=1 is present', () => {
      expect(
        buildSttNetworkFetchUrl(
          'https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js?foo=bar',
          'https://localhost',
        ),
      ).toBe('https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js?foo=bar&cors=1');
      expect(
        buildSttNetworkFetchUrl(
          'https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js?cors=1',
          'https://localhost',
        ),
      ).toBe('https://aispeaking.ir/models/stt/cactus/v4.2.2/cactus.js?cors=1');
    });
  });
});
