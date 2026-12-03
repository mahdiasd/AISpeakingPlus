import type { ThemeMode } from '../models/userProfile.js';

export interface ThemeRepository {
  /** Returns the persisted appearance mode, defaulting to `'system'`. */
  getThemeMode(): ThemeMode;
  /** Persists the appearance mode. */
  saveThemeMode(mode: ThemeMode): void;
}
