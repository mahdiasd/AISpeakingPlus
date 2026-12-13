import { StorageKeys } from '@aispeaking/api';

/** Fired (on `window`) when a registered user's token was rejected with `401`. */
export const SESSION_EXPIRED_EVENT = 'aispeaking:session-expired';

export interface SessionStorageLike {
  getItem(key: string): string | null;
  removeItem(key: string): void;
}

/**
 * Builds the global `401` handler. A rejected token is always cleared, but the user is only told
 * (and sent to login) when a token was actually present: guests have none, and parallel 401s of the
 * same expired session must announce it once.
 */
export function createUnauthorizedHandler(
  storage: SessionStorageLike,
  announce: () => void,
): () => void {
  return () => {
    const hadSession = (storage.getItem(StorageKeys.TOKEN) ?? '').trim().length > 0;
    storage.removeItem(StorageKeys.TOKEN);
    storage.removeItem(StorageKeys.USER);
    if (hadSession) announce();
  };
}

/** Screens that already own the (re)authentication flow and must not be redirected. */
const AUTH_FLOW_PATHS = new Set(['/', '/intro', '/login']);

export function shouldRedirectToLogin(pathname: string): boolean {
  return !AUTH_FLOW_PATHS.has(pathname.replace(/\/+$/, '') || '/');
}
