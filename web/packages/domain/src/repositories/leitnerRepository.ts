import type { DataResult } from '../models/dataResult.js';
import type {
  AddLeitnerCardInput,
  LeitnerCard,
  LeitnerCardsQuery,
  LeitnerDueSummary,
  LeitnerReminder,
  LeitnerStats,
  SetLeitnerReminderInput,
} from '../models/leitner.js';

/**
 * Leitner flashcards, spaced-repetition review, statistics, and daily reminder
 * configuration. Mirrors the Ktor routes under `/api/v2/leitner/*`.
 */
export interface LeitnerRepository {
  /** Compact due-count summary used by the Journey Map edge tab (`GET /stats`). */
  getDueCardsSummary(): Promise<DataResult<LeitnerDueSummary>>;

  /** Full statistics: total, due, and per-box counts (`GET /stats`). */
  getStats(): Promise<DataResult<LeitnerStats>>;

  /** Lists flashcards, optionally filtered by box (1–5) and/or due-only (`GET /cards`). */
  getCards(query?: LeitnerCardsQuery): Promise<DataResult<readonly LeitnerCard[]>>;

  /** Adds a custom flashcard to Box 1 (`POST /cards`). */
  addCard(input: AddLeitnerCardInput): Promise<DataResult<LeitnerCard>>;

  /** Deletes a flashcard by id (`DELETE /cards/{cardId}`). */
  deleteCard(cardId: string): Promise<DataResult<boolean>>;

  /** Records a review result, advancing or dropping the card by one box (`POST /review`). */
  reviewCard(cardId: string, remembered: boolean): Promise<DataResult<LeitnerCard>>;

  /** Reads the daily study reminder time and enabled flag (`GET /reminder-time`). */
  getReminderTime(): Promise<DataResult<LeitnerReminder>>;

  /** Persists the daily study reminder time and enabled flag (`POST /reminder-time`). */
  setReminderTime(input: SetLeitnerReminderInput): Promise<DataResult<LeitnerReminder>>;
}
