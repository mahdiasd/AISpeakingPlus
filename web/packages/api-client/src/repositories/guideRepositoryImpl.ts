import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

const KNOWN_GUIDE_KEYS = ['journey_map', 'chat', 'leitner'] as const;

export class GuideRepositoryImpl implements GuideRepository {
  private readonly trackedKeys = new Set<string>(KNOWN_GUIDE_KEYS);

  constructor(private readonly storage: StorageAdapter) {}

  isGuideCompleted(screenKey: string): boolean {
    this.trackedKeys.add(screenKey);
    return this.storage.getItem(`${StorageKeys.GUIDE_COMPLETED_PREFIX}${screenKey}`) === 'true';
  }

  markGuideCompleted(screenKey: string): void {
    this.trackedKeys.add(screenKey);
    this.storage.setItem(`${StorageKeys.GUIDE_COMPLETED_PREFIX}${screenKey}`, 'true');
  }

  resetGuide(screenKey: string): void {
    this.storage.removeItem(`${StorageKeys.GUIDE_COMPLETED_PREFIX}${screenKey}`);
  }

  resetAllGuides(): void {
    for (const key of this.trackedKeys) {
      this.resetGuide(key);
    }
  }
}
