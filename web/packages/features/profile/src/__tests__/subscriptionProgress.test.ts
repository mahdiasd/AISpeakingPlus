import { describe, expect, it } from 'vitest';
import { remainingSubscriptionFraction } from '../subscriptionProgress.js';

const base = { startedAt: '2026-07-01T00:00:00Z', expiresAt: '2026-12-28T00:00:00Z' };

describe('remainingSubscriptionFraction', () => {
  it('returns remaining/total for a valid period', () => {
    const f = remainingSubscriptionFraction({ ...base, remainingDays: 28 });
    expect(f).toBeCloseTo(28 / 180, 2);
  });

  it('clamps to the 0..1 range', () => {
    expect(remainingSubscriptionFraction({ ...base, remainingDays: 999 })).toBe(1);
    expect(remainingSubscriptionFraction({ ...base, remainingDays: -3 })).toBe(0);
  });

  it('returns null when the period cannot be derived', () => {
    expect(remainingSubscriptionFraction({ startedAt: null, expiresAt: base.expiresAt, remainingDays: 5 })).toBeNull();
    expect(remainingSubscriptionFraction({ startedAt: 'x', expiresAt: base.expiresAt, remainingDays: 5 })).toBeNull();
    expect(
      remainingSubscriptionFraction({ startedAt: base.expiresAt, expiresAt: base.startedAt, remainingDays: 5 }),
    ).toBeNull();
  });
});
