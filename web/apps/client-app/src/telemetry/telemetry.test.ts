import { describe, expect, it } from 'vitest';
import { normalizeError, resolveScreenName } from './telemetry.js';

describe('resolveScreenName', () => {
  it('maps core routes to canonical Firebase screen names', () => {
    expect(resolveScreenName('/')).toBe('splash');
    expect(resolveScreenName('/home')).toBe('home');
    expect(resolveScreenName('/main')).toBe('home');
    expect(resolveScreenName('/stages/')).toBe('stages');
    expect(resolveScreenName('/leaderboard')).toBe('leaderboard');
    expect(resolveScreenName('/leitner')).toBe('leitner');
    expect(resolveScreenName('/profile')).toBe('profile');
    expect(resolveScreenName('/subscription')).toBe('subscription');
    expect(resolveScreenName('/payment-result')).toBe('payment_result');
    expect(resolveScreenName('/placement-test')).toBe('placement_test');
  });

  it('aggregates all dynamic chat stage routes under chat', () => {
    expect(resolveScreenName('/chat/stage-01-intro')).toBe('chat');
    expect(resolveScreenName('/chat/stage-21-ordering-takeaway')).toBe('chat');
  });
});

describe('normalizeError', () => {
  it('extracts message and stack from Error instances', () => {
    const err = new Error('boom');
    const result = normalizeError(err);
    expect(result.message).toBe('boom');
    expect(result.stack).toContain('boom');
  });

  it('handles string and non-Error values safely', () => {
    expect(normalizeError('raw failure').message).toBe('raw failure');
    expect(normalizeError({ code: 500 }).message).toBe('{"code":500}');
  });
});
