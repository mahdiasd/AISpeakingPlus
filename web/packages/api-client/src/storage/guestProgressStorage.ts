import type { LocalGuestProgress, StageProgress } from '@aispeaking/domain/models/stage';
import type { StorageAdapter } from './storageAdapter.js';
import { StorageKeys } from './storageKeys.js';

export function readLocalGuestProgressList(storage: StorageAdapter): LocalGuestProgress[] {
  const raw = storage.getItem(StorageKeys.GUEST_PROGRESS);
  if (!raw || raw.trim().length === 0) return [];

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalGuestProgress =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as LocalGuestProgress).stageId === 'string' &&
        typeof (item as LocalGuestProgress).stars === 'number' &&
        typeof (item as LocalGuestProgress).score === 'number' &&
        typeof (item as LocalGuestProgress).completedAt === 'string',
    );
  } catch {
    return [];
  }
}

export function saveLocalGuestProgressItem(
  storage: StorageAdapter,
  progress: LocalGuestProgress,
): void {
  const list = readLocalGuestProgressList(storage);
  const idx = list.findIndex((item) => item.stageId === progress.stageId);
  if (idx >= 0) {
    const existing = list[idx]!;
    list[idx] = {
      stageId: progress.stageId,
      stars: Math.max(existing.stars, progress.stars),
      score: Math.max(existing.score, progress.score),
      completedAt: progress.completedAt,
    };
  } else {
    list.push(progress);
  }
  storage.setItem(StorageKeys.GUEST_PROGRESS, JSON.stringify(list));
}

export function clearLocalGuestProgressList(storage: StorageAdapter): void {
  storage.removeItem(StorageKeys.GUEST_PROGRESS);
}

export function toLocalGuestStageProgress(local: LocalGuestProgress): StageProgress {
  return {
    id: 'local-guest',
    userId: 'guest',
    stageId: local.stageId,
    stars: local.stars,
    bestScore: local.score,
    repeatCount: 1,
    completedAt: local.completedAt,
    updatedAt: local.completedAt,
  };
}
