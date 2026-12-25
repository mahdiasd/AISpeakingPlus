import { describe, expect, it } from 'vitest';
import {
  buildGuideSteps,
  CHAT_GUIDE_KEY,
  createInitialChatState,
  deriveIsAtBottom,
  DEFAULT_USER_LEVEL,
  toggleTokenSelection,
  tokenizeSentence,
} from '../ChatContract.js';

describe('tokenizeSentence', () => {
  it('splits on whitespace and strips punctuation from cleaned tokens', () => {
    const tokens = tokenizeSentence("Hello, world! I'd love to try.");
    expect(tokens.map((t) => t.raw)).toEqual(['Hello,', 'world!', "I'd", 'love', 'to', 'try.']);
    expect(tokens.map((t) => t.clean)).toEqual(['Hello', 'world', "I'd", 'love', 'to', 'try']);
    expect(tokens[0]?.index).toBe(0);
  });
});

describe('toggleTokenSelection', () => {
  it('selects a single token then expands contiguously to the right and left', () => {
    let selection = toggleTokenSelection(new Set(), 2);
    expect([...selection].sort()).toEqual([2]);
    selection = toggleTokenSelection(selection, 3);
    expect([...selection].sort()).toEqual([2, 3]);
    selection = toggleTokenSelection(selection, 1);
    expect([...selection].sort()).toEqual([1, 2, 3]);
  });

  it('shrinks from either edge', () => {
    let selection = toggleTokenSelection(new Set([1, 2, 3, 4]), 4);
    expect([...selection].sort()).toEqual([1, 2, 3]);
    selection = toggleTokenSelection(selection, 1);
    expect([...selection].sort()).toEqual([2, 3]);
  });

  it('resets to the tapped token when a disconnected token is chosen', () => {
    const selection = toggleTokenSelection(new Set([1, 2, 3]), 8);
    expect([...selection]).toEqual([8]);
  });

  it('deselects the only selected token when tapped again', () => {
    const selection = toggleTokenSelection(new Set([5]), 5);
    expect(selection.size).toBe(0);
  });
});

describe('deriveIsAtBottom', () => {
  it('is true within a 24px threshold of the bottom', () => {
    expect(deriveIsAtBottom(1000, 500, 100)).toBe(false);
    expect(deriveIsAtBottom(1000, 880, 100)).toBe(true);
    expect(deriveIsAtBottom(1000, 1000, 100)).toBe(true);
  });
});

describe('chat contract defaults', () => {
  it('exposes the 5-step guide tour and a pristine state', () => {
    const steps = buildGuideSteps();
    expect(steps.map((s) => s.key)).toEqual([
      'chat_mic',
      'chat_keyboard',
      'chat_objective',
      'chat_level',
      'chat_hint',
    ]);
    expect(CHAT_GUIDE_KEY).toBe('chat');
    const state = createInitialChatState();
    expect(state.userLevel).toBe(DEFAULT_USER_LEVEL);
    expect(state.inputMode).toBe('VOICE');
    expect(state.messages).toEqual([]);
  });
});

describe('deriveUserScrolledAway', () => {
  it('stays pinned when content grows below a programmatic scroll (scrollTop did not decrease)', async () => {
    const { deriveUserScrolledAway } = await import('../ChatContract.js');
    // Viewport was at the bottom (top=500), then the typewriter grew the content by 200px
    // before the async scroll event was delivered: gap is now 200 but the user did nothing.
    expect(
      deriveUserScrolledAway({ wasAway: false, scrollHeight: 1400, scrollTop: 500, clientHeight: 700, lastScrollTop: 500 }),
    ).toBe(false);
  });

  it('marks away only when the user moves up and is no longer at the bottom', async () => {
    const { deriveUserScrolledAway } = await import('../ChatContract.js');
    expect(
      deriveUserScrolledAway({ wasAway: false, scrollHeight: 1400, scrollTop: 300, clientHeight: 700, lastScrollTop: 500 }),
    ).toBe(true);
  });

  it('stays away while the user scrolls down but has not reached the bottom', async () => {
    const { deriveUserScrolledAway } = await import('../ChatContract.js');
    expect(
      deriveUserScrolledAway({ wasAway: true, scrollHeight: 1400, scrollTop: 400, clientHeight: 700, lastScrollTop: 300 }),
    ).toBe(true);
  });

  it('re-pins when the user reaches the bottom', async () => {
    const { deriveUserScrolledAway } = await import('../ChatContract.js');
    expect(
      deriveUserScrolledAway({ wasAway: true, scrollHeight: 1400, scrollTop: 690, clientHeight: 700, lastScrollTop: 600 }),
    ).toBe(false);
  });
});
