import { useEffect } from 'react';
import { StorageKeys } from '@aispeaking/api';
import type { ThemeMode } from '@aispeaking/domain';

/** Cross-component / cross-tab theme change notification event name. */
export const THEME_CHANGE_EVENT = 'aispeaking-theme-change';

function prefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

/** Resolves a `ThemeMode` to a concrete `light` / `dark` value (system follows the OS). */
export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  return prefersDark() ? 'dark' : 'light';
}

/** Reads the persisted theme mode from storage, defaulting to `'system'`. */
export function readStoredThemeMode(): ThemeMode {
  try {
    const saved = globalThis.localStorage?.getItem(StorageKeys.THEME_MODE);
    if (saved === 'system' || saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'system';
}

/** Applies a theme mode to `document.documentElement[data-theme]` immediately. */
export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', resolveTheme(mode));
}

/**
 * Applies the mode to the DOM and notifies every listener (other components / tabs)
 * so the appearance updates instantly without a reload.
 */
export function notifyThemeChange(mode: ThemeMode): void {
  applyThemeMode(mode);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: mode }));
  }
}

/**
 * Keeps `document.documentElement[data-theme]` in sync with the persisted `ThemeMode`,
 * the OS `prefers-color-scheme` (when mode is `system`) and in-app theme changes.
 */
export function useThemeSync(): void {
  useEffect(() => {
    const apply = () => applyThemeMode(readStoredThemeMode());
    apply();

    const handleThemeChange = () => apply();
    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === StorageKeys.THEME_MODE) apply();
    };
    window.addEventListener('storage', handleStorage);

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const handleSystemChange = () => {
      if (readStoredThemeMode() === 'system') apply();
    };
    mql?.addEventListener('change', handleSystemChange);

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      window.removeEventListener('storage', handleStorage);
      mql?.removeEventListener('change', handleSystemChange);
    };
  }, []);
}
