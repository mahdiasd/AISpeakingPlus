import type { DataResult } from '../models/dataResult.js';
import type {
  EvaluationSession,
  GrammarErrorDetail,
  HintSuggestion,
  StageChatStreamEvent,
  StageChatTurnResult,
} from '../models/chat.js';

/** A single dialogue turn forwarded as conversation history. */
export interface ChatHistoryMessage {
  readonly role: 'User' | 'Model';
  readonly content: string;
}

/** Parameters shared by streaming and non-streaming chat turns. */
export interface ChatTurnParams {
  readonly stageId: string;
  /** `null` requests the AI's opening greeting. */
  readonly userMessage: string | null;
  readonly history: readonly ChatHistoryMessage[];
  readonly userLevel: string;
}

/** Evaluation submission payload for `POST /api/v2/stages/{stageId}/evaluate`. */
export interface EvaluationSubmission {
  readonly stageId: string;
  readonly objectiveCompleted: boolean;
  readonly hintsUsedCount: number;
  readonly turnsCount: number;
  readonly grammarErrorsCount: number;
  readonly grammarErrors: readonly GrammarErrorDetail[];
  readonly transcript: readonly ChatHistoryMessage[];
}

/**
 * AI stage conversation, hint generation, and rubric evaluation.
 * Mirrors `POST /api/v2/stages/{stageId}/chat`, `/chat/stream`, `/hint`, and `/evaluate`.
 */
export interface ChatRepository {
  /** Streams an AI turn incrementally (SSE). */
  streamChatTurn(
    params: ChatTurnParams,
    signal?: AbortSignal,
  ): AsyncGenerator<StageChatStreamEvent, void, void>;

  /** Processes a full AI turn in one request (non-streaming parity). */
  sendChatTurn(params: ChatTurnParams): Promise<DataResult<StageChatTurnResult>>;

  /** Generates a conversational suggestion + Persian explanation. */
  requestHint(
    stageId: string,
    messages: readonly ChatHistoryMessage[],
    userLevel: string,
  ): Promise<DataResult<HintSuggestion>>;

  /** Scores the conversation transcript and awards rubric stars. */
  submitEvaluation(submission: EvaluationSubmission): Promise<DataResult<EvaluationSession>>;
}
