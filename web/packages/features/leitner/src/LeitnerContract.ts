import { toFaDigits } from '@aispeaking/ui';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import type {
  LeitnerBox,
  LeitnerCard,
  LeitnerReminder,
  LeitnerStats,
} from '@aispeaking/domain/models/leitner';
import { isLeitnerCardDue, resolveLeitnerBox } from '@aispeaking/domain/models/leitner';

/** Centered RTL screen title. */
export const LEITNER_TITLE = 'جعبه لایتنر';

/** Analytics events mirroring the KMP Leitner flows. */
export const LEITNER_OPENED_EVENT = 'leitner_opened';
export const LEITNER_REVIEW_STARTED_EVENT = 'leitner_review_started';

/** Box filter selection: all cards, due-only, or a specific box (1–5). */
export type LeitnerFilter = 'all' | 'due' | LeitnerBox;

export interface LeitnerFilterTab {
  readonly key: LeitnerFilter;
  readonly label: string;
  readonly count: number;
}

export interface LeitnerUiState {
  /** Whether the session is a guest (Leitner endpoints require authentication). */
  readonly isGuest: boolean;
  readonly isLoading: boolean;
  readonly isRefreshing: boolean;
  /** A mutation (add / delete / review / reminder save) is in flight. */
  readonly isMutating: boolean;
  readonly stats: LeitnerStats | null;
  readonly cards: readonly LeitnerCard[];
  readonly activeFilter: LeitnerFilter;
  readonly errorMessage: string | null;
  /** Transient error surfaced for add/delete/review failures. */
  readonly mutationError: string | null;
  readonly selectedCardId: string | null;
  readonly showAddSheet: boolean;
  readonly isLookingUp: boolean;
  readonly lookupError: string | null;
  readonly lookupEntry: DictionaryEntry | null;
  readonly addError: string | null;
  readonly reminder: LeitnerReminder | null;
  readonly showReminderSheet: boolean;
  readonly reminderError: string | null;
  /** Snapshot of due card ids captured when the review session opens. */
  readonly reviewQueueIds: readonly string[];
  readonly reviewIndex: number;
  readonly reviewRevealed: boolean;
  readonly reviewPromoted: number;
  readonly reviewDemoted: number;
  readonly reviewFinished: boolean;
  readonly isReviewOpen: boolean;
}

export type LeitnerIntent =
  | { readonly type: 'REFRESH' }
  | { readonly type: 'BACK_CLICKED' }
  | { readonly type: 'LOGIN_CLICKED' }
  | { readonly type: 'FILTER_CHANGED'; readonly filter: LeitnerFilter }
  | { readonly type: 'CARD_OPENED'; readonly cardId: string }
  | { readonly type: 'CARD_DETAIL_CLOSED' }
  | { readonly type: 'DELETE_CARD'; readonly cardId: string }
  | { readonly type: 'ADD_CARD_OPENED' }
  | { readonly type: 'ADD_CARD_DISMISSED' }
  | { readonly type: 'LOOKUP_WORD'; readonly query: string }
  | { readonly type: 'LOOKUP_RESET' }
  | { readonly type: 'ADD_LEXICON_CARD'; readonly lexiconId: string }
  | {
      readonly type: 'ADD_CARD_SUBMITTED';
      readonly customWord: string;
      readonly customMeaning: string;
      readonly customExample: string;
    }
  | { readonly type: 'REVIEW_STARTED' }
  | { readonly type: 'REVIEW_CARD_FLIPPED' }
  | { readonly type: 'REVIEW_CARD_ANSWERED'; readonly remembered: boolean }
  | { readonly type: 'REVIEW_CLOSED' }
  | { readonly type: 'REMINDER_OPENED' }
  | { readonly type: 'REMINDER_DISMISSED' }
  | {
      readonly type: 'REMINDER_SAVED';
      readonly hour: number;
      readonly minute: number;
      readonly enabled: boolean;
    }
  | { readonly type: 'DISMISS_MUTATION_ERROR' };

export type LeitnerEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'NAVIGATE_TO_LOGIN' };

/** Fire-and-forget analytics hook for Leitner interactions. */
export type LeitnerAnalyticsHandler = (
  eventName: string,
  params?: Readonly<Record<string, string | number>>,
) => void;

/** Persian label for a box number, e.g. `جعبه ۳`. */
export function leitnerBoxLabel(boxNumber: number): string {
  return `جعبه ${toFaDigits(resolveLeitnerBox(boxNumber))}`;
}

/** Human-readable next-review label (relative, Persian digits, BiDi friendly). */
export function formatLeitnerDueLabel(nextReviewAt: string, nowMs: number = Date.now()): string {
  const dueAt = Date.parse(nextReviewAt);
  if (!Number.isFinite(dueAt)) return '';
  const diffMs = dueAt - nowMs;
  if (diffMs <= 0) return 'آماده مرور';
  const dayMs = 86_400_000;
  if (diffMs < dayMs) return 'مرور بعدی: امروز';
  const days = Math.ceil(diffMs / dayMs);
  if (days <= 1) return 'مرور بعدی: فردا';
  return `مرور بعدی: ${toFaDigits(days)} روز دیگر`;
}

/** Filters the deck for the active tab. */
export function selectVisibleLeitnerCards(
  cards: readonly LeitnerCard[],
  filter: LeitnerFilter,
  nowMs: number = Date.now(),
): readonly LeitnerCard[] {
  switch (filter) {
    case 'all':
      return cards;
    case 'due':
      return cards.filter((card) => isLeitnerCardDue(card, nowMs));
    default:
      return cards.filter((card) => resolveLeitnerBox(card.boxNumber) === filter);
  }
}

/** Builds the tab list (`همه`, `آماده مرور`, `جعبه ۱`..`جعبه ۵`) with live counts. */
export function buildLeitnerFilterTabs(
  cards: readonly LeitnerCard[],
  nowMs: number = Date.now(),
): readonly LeitnerFilterTab[] {
  const dueCount = cards.reduce(
    (total, card) => (isLeitnerCardDue(card, nowMs) ? total + 1 : total),
    0,
  );

  const tabs: LeitnerFilterTab[] = [
    { key: 'all', label: 'همه', count: cards.length },
    { key: 'due', label: 'آماده مرور', count: dueCount },
  ];

  for (let box = 1; box <= 5; box += 1) {
    const boxNumber = box as LeitnerBox;
    const count = cards.reduce(
      (total, card) => (resolveLeitnerBox(card.boxNumber) === boxNumber ? total + 1 : total),
      0,
    );
    tabs.push({ key: boxNumber, label: leitnerBoxLabel(boxNumber), count });
  }

  return tabs;
}

/** Box tone palette so each box gets a distinct ambient glow. */
export type LeitnerBoxTone = 'sky' | 'blue' | 'violet' | 'gold' | 'ruby';

const BOX_TONES: Readonly<Record<LeitnerBox, LeitnerBoxTone>> = {
  1: 'sky',
  2: 'blue',
  3: 'violet',
  4: 'gold',
  5: 'ruby',
};

export function leitnerBoxTone(boxNumber: number): LeitnerBoxTone {
  return BOX_TONES[resolveLeitnerBox(boxNumber)] ?? 'sky';
}

/** Applies a server-returned review result to the cached statistics (optimistic). */
export function applyLeitnerReviewToStats(
  stats: LeitnerStats | null,
  previous: LeitnerCard,
  next: LeitnerCard,
): LeitnerStats | null {
  if (stats === null) return null;
  const previousBox = resolveLeitnerBox(previous.boxNumber);
  const nextBox = resolveLeitnerBox(next.boxNumber);
  const boxCounts: Record<number, number> = { ...stats.boxCounts };
  boxCounts[previousBox] = Math.max(0, (boxCounts[previousBox] ?? 0) - 1);
  boxCounts[nextBox] = (boxCounts[nextBox] ?? 0) + 1;
  // A reviewed card is rescheduled at least one day out, so it leaves today's due set.
  const wasDue = isLeitnerCardDue(previous);
  return {
    totalCards: stats.totalCards,
    dueCards: wasDue ? Math.max(0, stats.dueCards - 1) : stats.dueCards,
    boxCounts,
  };
}

/** Applies a newly added card (Box 1, due now) to the cached statistics. */
export function applyLeitnerCardAddedToStats(stats: LeitnerStats | null): LeitnerStats | null {
  if (stats === null) return null;
  const boxCounts: Record<number, number> = { ...stats.boxCounts };
  boxCounts[1] = (boxCounts[1] ?? 0) + 1;
  return {
    totalCards: stats.totalCards + 1,
    dueCards: stats.dueCards + 1,
    boxCounts,
  };
}

/** Applies a deleted card to the cached statistics. */
export function applyLeitnerCardRemovedFromStats(
  stats: LeitnerStats | null,
  card: LeitnerCard,
  nowMs: number = Date.now(),
): LeitnerStats | null {
  if (stats === null) return null;
  const box = resolveLeitnerBox(card.boxNumber);
  const boxCounts: Record<number, number> = { ...stats.boxCounts };
  boxCounts[box] = Math.max(0, (boxCounts[box] ?? 0) - 1);
  const wasDue = isLeitnerCardDue(card, nowMs);
  return {
    totalCards: Math.max(0, stats.totalCards - 1),
    dueCards: wasDue ? Math.max(0, stats.dueCards - 1) : stats.dueCards,
    boxCounts,
  };
}

/** Count of mastered (Box 5) cards from the statistics. */
export function leitnerMasteredCount(stats: LeitnerStats | null): number {
  if (stats === null) return 0;
  return stats.boxCounts[5] ?? 0;
}
