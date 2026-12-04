/** Compact due-card summary used by the Journey Map edge tab. */
export interface LeitnerDueSummary {
  readonly totalCards: number;
  readonly dueCards: number;
  readonly boxCounts: Readonly<Record<number, number>>;
}

/**
 * Full Leitner statistics returned by `GET /api/v2/leitner/stats`.
 * Server-shape identical to {@link LeitnerDueSummary}; kept as a named alias so the
 * deck screen and the Journey Map pill can evolve independently if ever needed.
 */
export type LeitnerStats = LeitnerDueSummary;

/** Leitner spaced-repetition box index (1–5). */
export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export const LEITNER_BOX_MIN = 1;
export const LEITNER_BOX_MAX = 5;

/**
 * Spaced repetition intervals in days, mirroring `LeitnerService.BOX_INTERVAL_DAYS`
 * on the server (1 → 1, 2 → 3, 3 → 7, 4 → 14, 5 → 30).
 */
export const LEITNER_BOX_INTERVALS: Readonly<Record<LeitnerBox, number>> = {
  1: 1,
  2: 3,
  3: 7,
  4: 14,
  5: 30,
};

/**
 * A single user flashcard as returned by the Leitner endpoints
 * (`UserFlashcard` on the server). Presentation fields (`headword`, `meaningFa`, …)
 * are already resolved server-side from the linked lexicon entry.
 */
export interface LeitnerCard {
  readonly id: string;
  readonly userId: string;
  readonly lexiconId: string | null;
  readonly customWord: string | null;
  readonly customMeaning: string | null;
  readonly customExample: string | null;
  readonly customAudioUrl: string | null;
  readonly boxNumber: number;
  readonly reviewCount: number;
  readonly lastReviewedAt: string | null;
  readonly nextReviewAt: string;
  readonly createdAt: string;
  readonly headword: string;
  readonly phonetic: string | null;
  readonly partOfSpeech: string | null;
  readonly meaningFa: string;
  readonly exampleEn: string | null;
  readonly exampleFa: string | null;
  readonly audioUrl: string | null;
}

/** Daily study reminder configuration (`HH:mm` + enabled flag). */
export interface LeitnerReminder {
  /** 24-hour `HH:mm` string, e.g. `"20:30"`. */
  readonly reminderTime: string;
  readonly enabled: boolean;
}

/** Payload for adding a flashcard (`POST /api/v2/leitner/cards`), either via `lexiconId` or custom fields. */
export interface AddLeitnerCardInput {
  readonly lexiconId?: string | null;
  readonly customWord?: string | null;
  readonly customMeaning?: string | null;
  readonly customExample?: string | null;
}

/** Query filters for `GET /api/v2/leitner/cards`. */
export interface LeitnerCardsQuery {
  readonly box?: LeitnerBox;
  readonly dueOnly?: boolean;
}

/** Payload for `POST /api/v2/leitner/reminder-time`. */
export interface SetLeitnerReminderInput {
  readonly hour: number;
  readonly minute: number;
  readonly enabled: boolean;
}

/** Clamps an arbitrary server box number into the canonical 1–5 range. */
export function resolveLeitnerBox(boxNumber: number): LeitnerBox {
  if (!Number.isFinite(boxNumber) || boxNumber <= LEITNER_BOX_MIN) return 1;
  if (boxNumber >= LEITNER_BOX_MAX) return 5;
  return Math.round(boxNumber) as LeitnerBox;
}

/** Whether a card is due for review at `nowMs` (defaults to the current time). */
export function isLeitnerCardDue(card: LeitnerCard, nowMs: number = Date.now()): boolean {
  const dueAt = Date.parse(card.nextReviewAt);
  if (!Number.isFinite(dueAt)) return false;
  return dueAt <= nowMs;
}

/** Formats an hour/minute pair into a zero-padded 24-hour `HH:mm` string. */
export function formatLeitnerTime(hour: number, minute: number): string {
  const safeHour = Math.min(23, Math.max(0, Math.trunc(hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.trunc(minute)));
  return `${String(safeHour).padStart(2, '0')}:${String(safeMinute).padStart(2, '0')}`;
}

/** Parses an `HH:mm` string into hour/minute, tolerating malformed input. */
export function parseLeitnerTime(value: string): { readonly hour: number; readonly minute: number } {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(value.trim());
  if (match === null) return { hour: 20, minute: 0 };
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return { hour: 20, minute: 0 };
  return {
    hour: Math.min(23, Math.max(0, hour)),
    minute: Math.min(59, Math.max(0, minute)),
  };
}
