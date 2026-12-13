import { describe, expect, it } from 'vitest';
import { deriveChatGuardInit } from './chatHistoryGuard.js';

describe('C23 — chat history guard', () => {
  it('pushes a fresh guard on a normal entry', () => {
    expect(deriveChatGuardInit({ idx: 3, key: 'a' })).toEqual({ adoptExistingGuard: false, initialIdx: 3 });
  });

  it('adopts the stale guard entry the browser returns to after leaving via another link', () => {
    expect(deriveChatGuardInit({ idx: 1, chatBackGuard: true })).toEqual({
      adoptExistingGuard: true,
      initialIdx: 1,
    });
  });

  it('tolerates missing / malformed state', () => {
    expect(deriveChatGuardInit(null)).toEqual({ adoptExistingGuard: false, initialIdx: 0 });
    expect(deriveChatGuardInit('x')).toEqual({ adoptExistingGuard: false, initialIdx: 0 });
    expect(deriveChatGuardInit({ idx: 'nope' })).toEqual({ adoptExistingGuard: false, initialIdx: 0 });
  });
});
