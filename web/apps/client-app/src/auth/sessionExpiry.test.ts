import { describe, expect, it, vi } from 'vitest';
import { createUnauthorizedHandler, shouldRedirectToLogin } from './sessionExpiry.js';

function makeStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    removeItem: (key: string) => void data.delete(key),
    has: (key: string) => data.has(key),
  };
}

describe('session expiry (security: no silent downgrade to guest)', () => {
  it('clears the token and announces the expiry when a registered user gets 401', () => {
    const storage = makeStorage({ token: 'jwt', user: '{}' });
    const announce = vi.fn();
    createUnauthorizedHandler(storage, announce)();
    expect(storage.has('token')).toBe(false);
    expect(storage.has('user')).toBe(false);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('announces only once when several parallel requests fail with 401', () => {
    const storage = makeStorage({ token: 'jwt' });
    const announce = vi.fn();
    const handler = createUnauthorizedHandler(storage, announce);
    handler();
    handler();
    handler();
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('stays silent for guests (no token)', () => {
    const announce = vi.fn();
    createUnauthorizedHandler(makeStorage({}), announce)();
    expect(announce).not.toHaveBeenCalled();
  });

  it('never redirects away from the auth flow screens', () => {
    expect(shouldRedirectToLogin('/')).toBe(false);
    expect(shouldRedirectToLogin('/intro')).toBe(false);
    expect(shouldRedirectToLogin('/login')).toBe(false);
    expect(shouldRedirectToLogin('/login/')).toBe(false);
    expect(shouldRedirectToLogin('/home')).toBe(true);
    expect(shouldRedirectToLogin('/chat/stage-1')).toBe(true);
  });
});
