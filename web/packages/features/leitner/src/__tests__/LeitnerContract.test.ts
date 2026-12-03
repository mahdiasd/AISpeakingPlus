import { describe, expect, it } from 'vitest';
import type { LeitnerCard, LeitnerStats } from '@aispeaking/domain/models/leitner';
import {
  applyLeitnerCardAddedToStats,
  applyLeitnerCardRemovedFromStats,
  applyLeitnerReviewToStats,
  buildLeitnerFilterTabs,
  formatLeitnerDueLabel,
  leitnerBoxLabel,
  leitnerBoxTone,
  leitnerMasteredCount,
  selectVisibleLeitnerCards,
} from '../LeitnerContract.js';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const DAY = 86_400_000;

function makeCard(overrides: Partial<LeitnerCard> = {}): LeitnerCard {
  return {
    id: 'card-1',
    userId: 'user-1',
    lexiconId: null,
    customWord: 'perseverance',
    customMeaning: 'پشتکار',
    customExample: null,
    customAudioUrl: null,
    boxNumber: 1,
    reviewCount: 0,
    lastReviewedAt: null,
    nextReviewAt: '2026-12-03T12:00:00Z',
    createdAt: '2026-12-03T12:00:00Z',
    headword: 'perseverance',
    phonetic: '/ˌpɜːsəˈvɪərəns/',
    partOfSpeech: 'noun',
    meaningFa: 'پشتکار',
    exampleEn: null,
    exampleFa: null,
    audioUrl: null,
    ...overrides,
  };
}

function makeStats(overrides: Partial<LeitnerStats> = {}): LeitnerStats {
  return {
    totalCards: 0,
    dueCards: 0,
    boxCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    ...overrides,
  };
}

describe('leitnerBoxLabel / leitnerBoxTone', () => {
  it('renders Persian box labels and distinct tone per box', () => {
    expect(leitnerBoxLabel(1)).toBe('جعبه ۱');
    expect(leitnerBoxLabel(5)).toBe('جعبه ۵');
    expect(leitnerBoxLabel(9)).toBe('جعبه ۵');
    expect(leitnerBoxTone(1)).toBe('sky');
    expect(leitnerBoxTone(3)).toBe('violet');
    expect(leitnerBoxTone(5)).toBe('ruby');
    expect(leitnerBoxTone(0)).toBe('sky');
  });
});

describe('formatLeitnerDueLabel', () => {
  it('labels overdue, tomorrow and multi-day reviews', () => {
    expect(formatLeitnerDueLabel('2026-12-09T12:00:00Z', NOW)).toBe('آماده مرور');
    expect(formatLeitnerDueLabel(new Date(NOW + DAY).toISOString(), NOW)).toBe('مرور بعدی: فردا');
    expect(formatLeitnerDueLabel(new Date(NOW + 3 * DAY).toISOString(), NOW)).toBe(
      'مرور بعدی: ۳ روز دیگر',
    );
    expect(formatLeitnerDueLabel('not-a-date', NOW)).toBe('');
  });
});

describe('selectVisibleLeitnerCards', () => {
  const cards = [
    makeCard({ id: 'a', boxNumber: 1, nextReviewAt: '2026-12-09T12:00:00Z' }),
    makeCard({ id: 'b', boxNumber: 2, nextReviewAt: new Date(NOW + 5 * DAY).toISOString() }),
    makeCard({ id: 'c', boxNumber: 2, nextReviewAt: '2026-12-01T12:00:00Z' }),
  ];

  it('returns all cards for the "all" tab', () => {
    expect(selectVisibleLeitnerCards(cards, 'all', NOW)).toHaveLength(3);
  });

  it('returns only due cards for the "due" tab', () => {
    const due = selectVisibleLeitnerCards(cards, 'due', NOW);
    expect(due.map((card) => card.id)).toEqual(['a', 'c']);
  });

  it('returns only cards in the selected box', () => {
    const box2 = selectVisibleLeitnerCards(cards, 2, NOW);
    expect(box2.map((card) => card.id)).toEqual(['b', 'c']);
    expect(selectVisibleLeitnerCards(cards, 4, NOW)).toHaveLength(0);
  });
});

describe('buildLeitnerFilterTabs', () => {
  it('builds tabs with live per-box counts plus the total and due counts', () => {
    const cards = [
      makeCard({ id: 'a', boxNumber: 1, nextReviewAt: '2026-12-09T12:00:00Z' }),
      makeCard({ id: 'b', boxNumber: 2, nextReviewAt: new Date(NOW + 5 * DAY).toISOString() }),
      makeCard({ id: 'c', boxNumber: 2, nextReviewAt: '2026-12-01T12:00:00Z' }),
    ];
    const tabs = buildLeitnerFilterTabs(cards, NOW);

    expect(tabs.map((tab) => tab.key)).toEqual(['all', 'due', 1, 2, 3, 4, 5]);
    expect(tabs.find((tab) => tab.key === 'all')?.count).toBe(3);
    expect(tabs.find((tab) => tab.key === 'due')?.count).toBe(2);
    expect(tabs.find((tab) => tab.key === 1)?.count).toBe(1);
    expect(tabs.find((tab) => tab.key === 2)?.count).toBe(2);
    expect(tabs.find((tab) => tab.key === 1)?.label).toBe('جعبه ۱');
  });
});

describe('statistics reducers', () => {
  it('applies a Box-2 promotion on review, decrementing the due count', () => {
    const stats = makeStats({ totalCards: 3, dueCards: 2, boxCounts: { 1: 1, 2: 2, 3: 0, 4: 0, 5: 0 } });
    const previous = makeCard({ id: 'b', boxNumber: 2, nextReviewAt: '2026-12-01T12:00:00Z' });
    const next = makeCard({ id: 'b', boxNumber: 3, nextReviewAt: new Date(NOW + 7 * DAY).toISOString() });

    const updated = applyLeitnerReviewToStats(stats, previous, next);

    expect(updated?.boxCounts[2]).toBe(1);
    expect(updated?.boxCounts[3]).toBe(1);
    expect(updated?.dueCards).toBe(1);
    expect(updated?.totalCards).toBe(3);
  });

  it('increments Box 1 totals when a card is added', () => {
    const updated = applyLeitnerCardAddedToStats(makeStats({ totalCards: 1, dueCards: 1, boxCounts: { 1: 1 } }));
    expect(updated?.totalCards).toBe(2);
    expect(updated?.dueCards).toBe(2);
    expect(updated?.boxCounts[1]).toBe(2);
  });

  it('decrements the right box when a card is removed', () => {
    const stats = makeStats({ totalCards: 4, dueCards: 1, boxCounts: { 1: 1, 2: 3, 3: 0, 4: 0, 5: 0 } });
    const card = makeCard({ id: 'c', boxNumber: 2, nextReviewAt: new Date(NOW + 6 * DAY).toISOString() });

    const updated = applyLeitnerCardRemovedFromStats(stats, card, NOW);

    expect(updated?.totalCards).toBe(3);
    expect(updated?.boxCounts[2]).toBe(2);
    expect(updated?.dueCards).toBe(1);
  });

  it('returns null when there are no statistics to reduce', () => {
    expect(applyLeitnerCardAddedToStats(null)).toBeNull();
    expect(applyLeitnerReviewToStats(null, makeCard(), makeCard({ boxNumber: 2 }))).toBeNull();
    expect(applyLeitnerCardRemovedFromStats(null, makeCard(), NOW)).toBeNull();
  });

  it('reports the mastered (Box 5) count', () => {
    expect(leitnerMasteredCount(makeStats({ boxCounts: { 5: 4 } }))).toBe(4);
    expect(leitnerMasteredCount(null)).toBe(0);
  });
});
