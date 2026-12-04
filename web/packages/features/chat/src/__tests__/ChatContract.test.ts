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
  it('exposes the 3-step guide tour and a pristine state', () => {
    const steps = buildGuideSteps();
    expect(steps.map((s) => s.key)).toEqual(['chat_mic', 'chat_objective', 'chat_hint']);
    expect(CHAT_GUIDE_KEY).toBe('chat');
    const state = createInitialChatState();
    expect(state.userLevel).toBe(DEFAULT_USER_LEVEL);
    expect(state.inputMode).toBe('VOICE');
    expect(state.messages).toEqual([]);
  });
});
