import { describe, expect, it } from 'vitest';
import {
  CACTUS_ASSET_SHA256,
  IntegrityError,
  assertCactusAssetIntegrity,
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
});
