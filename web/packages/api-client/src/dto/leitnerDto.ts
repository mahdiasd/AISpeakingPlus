/** A user flashcard as returned by `GET/POST /api/v2/leitner/cards` (`UserFlashcard`). */
export interface LeitnerCardDto {
  readonly id: string;
  readonly userId: string;
  readonly lexiconId?: string | null;
  readonly customWord?: string | null;
  readonly customMeaning?: string | null;
  readonly customExample?: string | null;
  readonly customAudioUrl?: string | null;
  readonly boxNumber: number;
  readonly reviewCount: number;
  readonly lastReviewedAt?: string | null;
  readonly nextReviewAt: string;
  readonly createdAt: string;
  readonly headword?: string | null;
  readonly phonetic?: string | null;
  readonly partOfSpeech?: string | null;
  readonly meaningFa?: string | null;
  readonly exampleEn?: string | null;
  readonly exampleFa?: string | null;
  readonly audioUrl?: string | null;
}

/** `GET /api/v2/leitner/stats` response body. */
export interface LeitnerStatsResponseDto {
  readonly totalCards: number;
  readonly dueCards: number;
  readonly boxCounts?: Record<string, number>;
}

/** `POST /api/v2/leitner/cards` request body (`AddFlashcardRequest`). */
export interface AddFlashcardRequestDto {
  readonly lexiconId?: string | null;
  readonly customWord?: string | null;
  readonly customMeaning?: string | null;
  readonly customExample?: string | null;
  readonly customAudioUrl?: string | null;
}

/** `POST /api/v2/leitner/review` request body (`ReviewCardRequest`). */
export interface ReviewCardRequestDto {
  readonly cardId: string;
  readonly remembered: boolean;
}

/** `POST /api/v2/leitner/reminder-time` request body (`SetReminderTimeRequest`). */
export interface SetReminderTimeRequestDto {
  readonly reminderTime?: string | null;
  readonly hour?: number | null;
  readonly minute?: number | null;
  readonly enabled?: boolean | null;
  /** IANA zone id of the client, e.g. `Asia/Tehran`. */
  readonly timezone?: string | null;
}

/** `GET/POST /api/v2/leitner/reminder-time` response body (`ReminderTimeResponse`). */
export interface ReminderTimeResponseDto {
  readonly reminderTime: string;
  readonly enabled?: boolean;
}
