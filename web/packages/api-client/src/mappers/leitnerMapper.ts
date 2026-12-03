import type { LeitnerCard, LeitnerDueSummary, LeitnerReminder } from '@aispeaking/domain/models/leitner';
import type {
  LeitnerCardDto,
  LeitnerStatsResponseDto,
  ReminderTimeResponseDto,
} from '../dto/leitnerDto.js';

/** Maps `LeitnerStatsResponseDto` (string-keyed `boxCounts`) to a numeric-keyed domain summary. */
export function mapLeitnerStatsDtoToDomain(dto: LeitnerStatsResponseDto): LeitnerDueSummary {
  const boxCounts: Record<number, number> = {};
  if (dto.boxCounts) {
    for (const [key, value] of Object.entries(dto.boxCounts)) {
      const boxNumber = Number(key);
      if (Number.isFinite(boxNumber) && typeof value === 'number') {
        boxCounts[boxNumber] = value;
      }
    }
  }

  return {
    totalCards: dto.totalCards,
    dueCards: dto.dueCards,
    boxCounts,
  };
}

/**
 * Maps a `UserFlashcard` DTO to the domain `LeitnerCard`. The server already resolves the
 * effective presentation fields (custom values win over the linked lexicon entry), but we
 * fall back to the custom fields defensively so a partially-populated payload never breaks
 * the UI.
 */
export function mapLeitnerCardDtoToDomain(dto: LeitnerCardDto): LeitnerCard {
  const customWord = dto.customWord ?? null;
  const customMeaning = dto.customMeaning ?? null;
  const customAudioUrl = dto.customAudioUrl ?? null;

  const headword =
    (dto.headword && dto.headword.trim().length > 0 ? dto.headword : null) ??
    (customWord && customWord.trim().length > 0 ? customWord : null) ??
    '';

  const meaningFa =
    (dto.meaningFa && dto.meaningFa.trim().length > 0 ? dto.meaningFa : null) ??
    (customMeaning && customMeaning.trim().length > 0 ? customMeaning : null) ??
    '';

  return {
    id: dto.id,
    userId: dto.userId,
    lexiconId: dto.lexiconId ?? null,
    customWord,
    customMeaning,
    customExample: dto.customExample ?? null,
    customAudioUrl,
    boxNumber: dto.boxNumber,
    reviewCount: dto.reviewCount,
    lastReviewedAt: dto.lastReviewedAt ?? null,
    nextReviewAt: dto.nextReviewAt,
    createdAt: dto.createdAt,
    headword,
    phonetic: dto.phonetic ?? null,
    partOfSpeech: dto.partOfSpeech ?? null,
    meaningFa,
    exampleEn: dto.exampleEn ?? null,
    exampleFa: dto.exampleFa ?? null,
    audioUrl: dto.audioUrl ?? customAudioUrl ?? null,
  };
}

/** Maps `ReminderTimeResponseDto` to the domain `LeitnerReminder` (defaults to enabled). */
export function mapReminderTimeDtoToDomain(dto: ReminderTimeResponseDto): LeitnerReminder {
  return {
    reminderTime: dto.reminderTime,
    enabled: dto.enabled ?? true,
  };
}
