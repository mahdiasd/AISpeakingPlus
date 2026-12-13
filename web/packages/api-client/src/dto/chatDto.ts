/** Data-transfer objects mirroring the Ktor stage chat / hint / evaluation payloads. */

/** A single conversation history entry (`StageChatMessageDto`). */
export interface StageChatMessageDto {
  readonly role: string;
  readonly content: string;
}

/** Request body for `POST /api/v2/stages/{stageId}/chat` and `/chat/stream` (`StageChatRequest`). */
export interface StageChatRequestDto {
  readonly message: string | null;
  readonly history: readonly StageChatMessageDto[];
  readonly userLevel: string | null;
}

/** Non-streaming response body (`StageChatResponse`, camelCase keys). */
export interface StageChatResponseDto {
  readonly message: string;
  readonly translatedMessage?: string | null;
  readonly audioUrl?: string | null;
  readonly hasGrammarError?: boolean;
  readonly correctedSentence?: string | null;
  readonly grammarFeedbackFa?: string;
  readonly objectiveCompleted?: boolean;
}

/**
 * Payload of the SSE `text_done` / `done` events (`StageChatStreamDonePayload`).
 * NOTE: the server serializes these with explicit `snake_case` `@SerialName` keys.
 */
export interface StageChatStreamDonePayloadDto {
  readonly message: string;
  readonly translated_message?: string | null;
  readonly has_grammar_error?: boolean;
  readonly corrected_sentence?: string | null;
  readonly grammar_feedback_fa?: string;
  readonly objective_completed?: boolean;
  readonly audio_url?: string | null;
}

/** Envelope of a single SSE `data:` frame (`StageChatStreamServerEvent`). */
export interface StageChatStreamServerEventDto {
  readonly type: string;
  readonly delta?: string | null;
  readonly payload?: StageChatStreamDonePayloadDto | null;
  readonly message?: string | null;
  readonly code?: number | null;
}

/** Request body for `POST /api/v2/stages/{stageId}/hint` (`HintRequest`). */
export interface HintRequestDto {
  readonly messages: readonly StageChatMessageDto[];
  readonly userLevel?: string | null;
}

/** Response body for `POST /api/v2/stages/{stageId}/hint` (`HintResponse`). */
export interface HintResponseDto {
  readonly suggestionEn: string;
  readonly explanationFa: string;
}

/** A single grammar error item (`GrammarErrorItem`). */
export interface GrammarErrorDto {
  readonly original: string;
  readonly correction: string;
  readonly explanationFa: string;
}

/** Request body for `POST /api/v2/stages/{stageId}/evaluate` (`EvaluationRequest`, camelCase). */
export interface EvaluationRequestDto {
  readonly objectiveCompleted: boolean;
  readonly hintsUsedCount: number;
  readonly turnsCount: number;
  readonly grammarErrorsCount: number;
  readonly grammarErrors: readonly GrammarErrorDto[];
  readonly transcript: readonly StageChatMessageDto[];
}

/** Response body for `POST /api/v2/stages/{stageId}/evaluate` (`EvaluationResponse`, camelCase). */
export interface EvaluationResponseDto {
  readonly stageId: string;
  readonly objectiveCompleted: boolean;
  readonly grammarErrorsCount: number;
  readonly hintsUsedCount: number;
  readonly totalPenalties: number;
  readonly starsEarned: number;
  readonly score: number;
  readonly isHighScore: boolean;
  readonly unlockedNextStage: boolean;
  readonly grammarErrors: readonly GrammarErrorDto[];
  readonly feedbackFa: string;
}
