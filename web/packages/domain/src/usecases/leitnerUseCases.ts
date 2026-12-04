import type { DataResult } from '../models/dataResult.js';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type {
  AddLeitnerCardInput,
  LeitnerCard,
  LeitnerCardsQuery,
  LeitnerReminder,
  LeitnerStats,
  SetLeitnerReminderInput,
} from '../models/leitner.js';
import type { LeitnerRepository } from '../repositories/leitnerRepository.js';

export const LEITNER_WORD_MAX_LENGTH = 64;
export const LEITNER_WORD_VALIDATION_MESSAGE =
  'واژه باید فقط شامل حروف انگلیسی باشد (بدون عدد و حروف فارسی).';
export const LEITNER_MEANING_VALIDATION_MESSAGE = 'معنی واژه را وارد کنید.';

// Latin headword: starts with a letter and may contain spaces, apostrophes and hyphens.
const LATIN_WORD_PATTERN = /^[A-Za-z][A-Za-z\s'’-]*$/;

/** Whether `value` is a plausible English headword accepted by the server validator. */
export function isLatinLeitnerWord(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > LEITNER_WORD_MAX_LENGTH) return false;
  return LATIN_WORD_PATTERN.test(trimmed);
}

/** Compact due-card count used by the Journey Map edge pill. */
export class GetDueCardsCountUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(): Promise<DataResult<number>> {
    const result = await this.leitnerRepository.getDueCardsSummary();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data.dueCards, result.message);
  }
}

/** Full Leitner statistics (total / due / per-box counts). */
export class GetLeitnerStatsUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  execute(): Promise<DataResult<LeitnerStats>> {
    return this.leitnerRepository.getStats();
  }
}

/** Lists flashcards, filtered by box and/or due-only. */
export class GetLeitnerCardsUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  execute(query: LeitnerCardsQuery = {}): Promise<DataResult<readonly LeitnerCard[]>> {
    return this.leitnerRepository.getCards(query);
  }
}

/** Validates and adds a flashcard (by `lexiconId` or custom fields) to the user deck (Box 1). */
export class AddLeitnerCardUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(input: AddLeitnerCardInput): Promise<DataResult<LeitnerCard>> {
    const lexiconId = input.lexiconId?.trim();
    if (lexiconId && lexiconId.length > 0) {
      return this.leitnerRepository.addCard({ lexiconId });
    }

    const customWord = (input.customWord ?? '').trim();
    if (!isLatinLeitnerWord(customWord)) {
      return errResult(createAppError('BAD_REQUEST', LEITNER_WORD_VALIDATION_MESSAGE, 400));
    }

    const customMeaning = (input.customMeaning ?? '').trim();
    if (customMeaning.length === 0) {
      return errResult(createAppError('BAD_REQUEST', LEITNER_MEANING_VALIDATION_MESSAGE, 400));
    }

    const customExample = input.customExample?.trim();

    return this.leitnerRepository.addCard({
      customWord,
      customMeaning,
      customExample: customExample && customExample.length > 0 ? customExample : null,
      lexiconId: null,
    });
  }
}

/** Deletes a flashcard from the user deck. */
export class DeleteLeitnerCardUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(cardId: string): Promise<DataResult<boolean>> {
    const id = cardId.trim();
    if (id.length === 0) {
      return errResult(createAppError('BAD_REQUEST', 'شناسه کارت نامعتبر است.', 400));
    }
    return this.leitnerRepository.deleteCard(id);
  }
}

/** Records a review result (`remembered` advances 1 box, otherwise drops 1 box). */
export class ReviewLeitnerCardUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(cardId: string, remembered: boolean): Promise<DataResult<LeitnerCard>> {
    const id = cardId.trim();
    if (id.length === 0) {
      return errResult(createAppError('BAD_REQUEST', 'شناسه کارت نامعتبر است.', 400));
    }
    return this.leitnerRepository.reviewCard(id, remembered);
  }
}

/** Reads the configured daily study reminder. */
export class GetLeitnerReminderUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  execute(): Promise<DataResult<LeitnerReminder>> {
    return this.leitnerRepository.getReminderTime();
  }
}

/** Validates and persists the daily study reminder time + enabled flag. */
export class SetLeitnerReminderUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(input: SetLeitnerReminderInput): Promise<DataResult<LeitnerReminder>> {
    const { hour, minute, enabled } = input;
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      return errResult(createAppError('BAD_REQUEST', 'ساعت یادآور باید بین ۰ تا ۲۳ باشد.', 400));
    }
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
      return errResult(createAppError('BAD_REQUEST', 'دقیقه یادآور باید بین ۰ تا ۵۹ باشد.', 400));
    }
    // The server accepts either a `HH:mm` string or hour/minute ints; send both for safety.
    return this.leitnerRepository.setReminderTime({ hour, minute, enabled });
  }
}
