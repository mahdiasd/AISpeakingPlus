import { describe, expect, it } from 'vitest';
import {
  normalizeAvatarKey,
  PROFILE_AVATARS,
  resolveProfileAvatar,
  resolveProfileAvatarUrl,
} from '../utils/avatars.js';

describe('PROFILE_AVATARS', () => {
  it('exposes 24 preset avatars (G-1..G-12, B-1..B-12)', () => {
    expect(PROFILE_AVATARS).toHaveLength(24);

    const expectedKeys = [
      ...Array.from({ length: 12 }, (_, i) => `G-${i + 1}`),
      ...Array.from({ length: 12 }, (_, i) => `B-${i + 1}`),
    ];
    expect(PROFILE_AVATARS.map((avatar) => avatar.key)).toEqual(expectedKeys);
  });

  it('every avatar has a distinct resolved asset URL', () => {
    const urls = new Set(PROFILE_AVATARS.map((avatar) => avatar.url));
    expect(urls.size).toBe(24);
    for (const avatar of PROFILE_AVATARS) {
      expect(avatar.url.length).toBeGreaterThan(0);
      expect(avatar.storageKey).toMatch(/^avatar_[gb]\d{1,2}$/);
    }
  });
});

describe('normalizeAvatarKey', () => {
  it('normalizes hyphenated, underscored, prefixed and bare keys', () => {
    expect(normalizeAvatarKey('G-1')).toBe('g1');
    expect(normalizeAvatarKey('avatar_g1')).toBe('g1');
    expect(normalizeAvatarKey('g1')).toBe('g1');
    expect(normalizeAvatarKey('B-12')).toBe('b12');
    expect(normalizeAvatarKey('avatar_b12')).toBe('b12');
    expect(normalizeAvatarKey('AVATAR-G7')).toBe('g7');
    expect(normalizeAvatarKey('')).toBe('');
    expect(normalizeAvatarKey(null)).toBe('');
  });
});

describe('resolveProfileAvatar', () => {
  it('resolves G-* and B-* keys across all accepted variants', () => {
    for (let i = 1; i <= 12; i += 1) {
      expect(resolveProfileAvatar(`G-${i}`).key).toBe(`G-${i}`);
      expect(resolveProfileAvatar(`avatar_g${i}`).key).toBe(`G-${i}`);
      expect(resolveProfileAvatar(`g${i}`).key).toBe(`G-${i}`);

      expect(resolveProfileAvatar(`B-${i}`).key).toBe(`B-${i}`);
      expect(resolveProfileAvatar(`avatar_b${i}`).key).toBe(`B-${i}`);
      expect(resolveProfileAvatar(`b${i}`).key).toBe(`B-${i}`);
    }
  });

  it('falls back to the default avatar (G-1) for empty or unknown keys', () => {
    expect(resolveProfileAvatar('').key).toBe('G-1');
    expect(resolveProfileAvatar(null).key).toBe('G-1');
    expect(resolveProfileAvatar('default_avatar').key).toBe('G-1');
    expect(resolveProfileAvatar('nope').key).toBe('G-1');
  });

  it('resolveProfileAvatarUrl returns the resolved asset URL', () => {
    expect(resolveProfileAvatarUrl('avatar_b5')).toBe(resolveProfileAvatar('B-5').url);
    expect(resolveProfileAvatarUrl('unknown')).toBe(PROFILE_AVATARS[0]?.url);
  });
});
