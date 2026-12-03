import type { ThemeMode } from '@aispeaking/domain/models/userProfile';
import type { ThemeRepository } from '@aispeaking/domain/repositories/themeRepository';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

const DEFAULT_THEME_MODE: ThemeMode = 'system';

export class ThemeRepositoryImpl implements ThemeRepository {
  constructor(private readonly storage: StorageAdapter) {}

  getThemeMode(): ThemeMode {
    const raw = this.storage.getItem(StorageKeys.THEME_MODE);
    if (raw === 'system' || raw === 'dark' || raw === 'light') {
      return raw;
    }
    return DEFAULT_THEME_MODE;
  }

  saveThemeMode(mode: ThemeMode): void {
    this.storage.setItem(StorageKeys.THEME_MODE, mode);
  }
}
