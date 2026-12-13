import type { SubscriptionSummary } from '@aispeaking/domain/models/userProfile';

const MS_PER_DAY = 86_400_000;

/**
 * Fraction (0..1) of the subscription period that is still left, or `null` when the period
 * length cannot be derived (missing/invalid dates) so the UI can omit the progress bar
 * instead of showing a misleading value.
 */
export function remainingSubscriptionFraction(
  subscription: Pick<SubscriptionSummary, 'startedAt' | 'expiresAt' | 'remainingDays'>,
): number | null {
  const { startedAt, expiresAt, remainingDays } = subscription;
  if (!startedAt || !expiresAt) return null;

  const start = Date.parse(startedAt);
  const end = Date.parse(expiresAt);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;

  const totalDays = Math.max(1, Math.round((end - start) / MS_PER_DAY));
  return Math.min(1, Math.max(0, remainingDays / totalDays));
}
