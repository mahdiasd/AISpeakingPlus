import avatarG1 from '../assets/avatars/avatar_g1.png';
import avatarG2 from '../assets/avatars/avatar_g2.png';
import avatarG3 from '../assets/avatars/avatar_g3.png';
import avatarG4 from '../assets/avatars/avatar_g4.png';
import avatarG5 from '../assets/avatars/avatar_g5.png';
import avatarG6 from '../assets/avatars/avatar_g6.png';
import avatarG7 from '../assets/avatars/avatar_g7.png';
import avatarG8 from '../assets/avatars/avatar_g8.png';
import avatarG9 from '../assets/avatars/avatar_g9.png';
import avatarG10 from '../assets/avatars/avatar_g10.png';
import avatarG11 from '../assets/avatars/avatar_g11.png';
import avatarG12 from '../assets/avatars/avatar_g12.png';
import avatarB1 from '../assets/avatars/avatar_b1.png';
import avatarB2 from '../assets/avatars/avatar_b2.png';
import avatarB3 from '../assets/avatars/avatar_b3.png';
import avatarB4 from '../assets/avatars/avatar_b4.png';
import avatarB5 from '../assets/avatars/avatar_b5.png';
import avatarB6 from '../assets/avatars/avatar_b6.png';
import avatarB7 from '../assets/avatars/avatar_b7.png';
import avatarB8 from '../assets/avatars/avatar_b8.png';
import avatarB9 from '../assets/avatars/avatar_b9.png';
import avatarB10 from '../assets/avatars/avatar_b10.png';
import avatarB11 from '../assets/avatars/avatar_b11.png';
import avatarB12 from '../assets/avatars/avatar_b12.png';

export interface ProfileAvatar {
  /** Canonical name used by the mobile clients (e.g. `G-1`, `B-12`). */
  readonly key: string;
  /** Storage key persisted by the backend / legacy clients (e.g. `avatar_g1`). */
  readonly storageKey: string;
  /** Resolved asset URL served by Vite. */
  readonly url: string;
}

/** The 24 preset profile avatars (`G-1`..`G-12`, `B-1`..`B-12`). */
export const PROFILE_AVATARS: readonly ProfileAvatar[] = [
  { key: 'G-1', storageKey: 'avatar_g1', url: avatarG1 },
  { key: 'G-2', storageKey: 'avatar_g2', url: avatarG2 },
  { key: 'G-3', storageKey: 'avatar_g3', url: avatarG3 },
  { key: 'G-4', storageKey: 'avatar_g4', url: avatarG4 },
  { key: 'G-5', storageKey: 'avatar_g5', url: avatarG5 },
  { key: 'G-6', storageKey: 'avatar_g6', url: avatarG6 },
  { key: 'G-7', storageKey: 'avatar_g7', url: avatarG7 },
  { key: 'G-8', storageKey: 'avatar_g8', url: avatarG8 },
  { key: 'G-9', storageKey: 'avatar_g9', url: avatarG9 },
  { key: 'G-10', storageKey: 'avatar_g10', url: avatarG10 },
  { key: 'G-11', storageKey: 'avatar_g11', url: avatarG11 },
  { key: 'G-12', storageKey: 'avatar_g12', url: avatarG12 },
  { key: 'B-1', storageKey: 'avatar_b1', url: avatarB1 },
  { key: 'B-2', storageKey: 'avatar_b2', url: avatarB2 },
  { key: 'B-3', storageKey: 'avatar_b3', url: avatarB3 },
  { key: 'B-4', storageKey: 'avatar_b4', url: avatarB4 },
  { key: 'B-5', storageKey: 'avatar_b5', url: avatarB5 },
  { key: 'B-6', storageKey: 'avatar_b6', url: avatarB6 },
  { key: 'B-7', storageKey: 'avatar_b7', url: avatarB7 },
  { key: 'B-8', storageKey: 'avatar_b8', url: avatarB8 },
  { key: 'B-9', storageKey: 'avatar_b9', url: avatarB9 },
  { key: 'B-10', storageKey: 'avatar_b10', url: avatarB10 },
  { key: 'B-11', storageKey: 'avatar_b11', url: avatarB11 },
  { key: 'B-12', storageKey: 'avatar_b12', url: avatarB12 },
];

const DEFAULT_AVATAR = PROFILE_AVATARS[0]!;

/**
 * Normalizes hyphenated, underscored or prefixed avatar keys
 * (`"G-1"`, `"avatar_g1"`, `"g1"`) into a single comparable token (`"g1"`).
 */
export function normalizeAvatarKey(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^avatar[_-]?/, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Resolves the matching preset avatar, falling back to the default (`G-1`). */
export function resolveProfileAvatar(avatarKey: string | null | undefined): ProfileAvatar {
  const normalized = normalizeAvatarKey(avatarKey);
  if (normalized.length === 0) return DEFAULT_AVATAR;
  return PROFILE_AVATARS.find((avatar) => normalizeAvatarKey(avatar.key) === normalized) ?? DEFAULT_AVATAR;
}

/** Resolves the asset URL for a given avatar key (falls back to `G-1`). */
export function resolveProfileAvatarUrl(avatarKey: string | null | undefined): string {
  return resolveProfileAvatar(avatarKey).url;
}
