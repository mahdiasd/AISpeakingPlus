import type { DataResult } from '../models/dataResult.js';
import { okResult } from '../models/dataResult.js';
import type {
  ChatMessage,
  EvaluationSession,
  GrammarErrorDetail,
  HintSuggestion,
  StageChatStreamEvent,
  StageChatTurnResult,
} from '../models/chat.js';
import { createAiMessage, createUserMessage } from '../models/chat.js';
import type {
  ChatHistoryMessage,
  ChatRepository,
  ChatTurnParams,
  EvaluationSubmission,
} from '../repositories/chatRepository.js';

/** Persian guidance shown when the learner finishes without completing the objective. */
export const EVALUATION_INCOMPLETE_FEEDBACK_FA =
  'مکالمه قبل از اینکه به هدف برسی تموم شد. برای دریافت ستاره و تکمیل مرحله، مکالمه رو ادامه بده.';

/**
 * Persian feedback shown when the server evaluation fails but the goal was met locally.
 * The result never reached the server, so it must not claim the progress was saved.
 */
export const EVALUATION_LOCAL_FALLBACK_FEEDBACK_FA =
  'ارتباط با سرور برقرار نشد و نتیجه‌ی این مرحله ذخیره نشد. اینترنتت رو چک کن و دوباره ثبتش کن.';

/** Rubric result derived from hint + grammar-error penalties. */
export interface EvaluationRubric {
  readonly stars: number;
  readonly score: number;
}

/**
 * Deterministic star/score rubric mirroring the server `EvaluationRubricService`:
 * penalties = hints + grammar errors → `0→3★/100`, `1→2★/85`, `2→1★/70`, `3+→0★/50`.
 * A missed objective always yields 0 stars / 0 score.
 */
export function calculateEvaluationRubric(
  hintsUsedCount: number,
  grammarErrorsCount: number,
  objectiveCompleted: boolean,
): EvaluationRubric {
  if (!objectiveCompleted) return { stars: 0, score: 0 };
  const penalties = Math.max(0, hintsUsedCount) + Math.max(0, grammarErrorsCount);
  const stars = penalties === 0 ? 3 : penalties === 1 ? 2 : penalties === 2 ? 1 : 0;
  const score = stars === 3 ? 100 : stars === 2 ? 85 : stars === 1 ? 70 : 50;
  return { stars, score };
}

/** Flattens the transcript into the server's `{ role, content }[]` history shape. */
export function buildChatHistory(messages: readonly ChatMessage[]): ChatHistoryMessage[] {
  const history: ChatHistoryMessage[] = [];
  for (const message of messages) {
    if (message.kind === 'user') {
      // The model never answered failed / in-flight turns; sending them yields back-to-back user turns.
      if (message.status.kind === 'failed' || message.status.kind === 'sending') continue;
      history.push({ role: 'User', content: message.message });
    } else if (message.kind === 'ai' && message.message.trim().length > 0) {
      history.push({ role: 'Model', content: message.message });
    }
  }
  return history;
}

/** Collects the grammar errors already surfaced on user bubbles for evaluation. */
export function collectLocalGrammarErrors(messages: readonly ChatMessage[]): GrammarErrorDetail[] {
  const errors: GrammarErrorDetail[] = [];
  for (const message of messages) {
    if (message.kind !== 'user') continue;
    const status = message.status;
    if (status.kind !== 'answered') continue;
    if (!status.hasGrammarError && status.grammar.trim().length === 0) continue;
    errors.push({
      original: message.message,
      correction: status.correctedSentence?.trim() || message.message,
      explanationFa: status.grammar,
    });
  }
  return errors;
}

/** Streams an AI conversation turn (SSE), exposing raw incremental events. */
export class SendStageChatMessageStreamUseCase {
  constructor(private readonly chatRepository: ChatRepository) {}

  execute(
    params: ChatTurnParams,
    signal?: AbortSignal,
  ): AsyncGenerator<StageChatStreamEvent, void, void> {
    return this.chatRepository.streamChatTurn(params, signal);
  }
}

/** Processes a full AI conversation turn in a single request. */
export class SendStageChatMessageUseCase {
  constructor(private readonly chatRepository: ChatRepository) {}

  execute(params: ChatTurnParams): Promise<DataResult<StageChatTurnResult>> {
    return this.chatRepository.sendChatTurn(params);
  }
}

/** Requests a conversational hint for the current dialogue. */
export class RequestStageHintUseCase {
  constructor(private readonly chatRepository: ChatRepository) {}

  execute(
    stageId: string,
    messages: readonly ChatMessage[],
    userLevel: string,
  ): Promise<DataResult<HintSuggestion>> {
    return this.chatRepository.requestHint(stageId, buildChatHistory(messages), userLevel);
  }
}

/**
 * Submits a stage evaluation and reconciles the local rubric with the server's result.
 * Short-circuits to a 0-star session when the objective was not completed, and falls
 * back to the deterministic local rubric when the network call fails.
 */
export class SubmitStageEvaluationUseCase {
  constructor(private readonly chatRepository: ChatRepository) {}

  async execute(submission: EvaluationSubmission): Promise<DataResult<EvaluationSession>> {
    const localErrors = submission.grammarErrors;
    const localErrorCount = localErrors.length;

    if (!submission.objectiveCompleted) {
      return okResult(
        this.buildLocalSession(submission.stageId, submission.hintsUsedCount, localErrors, {
          objectiveCompleted: false,
          stars: 0,
          score: 0,
          feedbackFa: EVALUATION_INCOMPLETE_FEEDBACK_FA,
          persisted: true,
        }),
      );
    }

    const result = await this.chatRepository.submitEvaluation({
      ...submission,
      grammarErrorsCount: Math.max(submission.grammarErrorsCount, localErrorCount),
    });

    if (!result.ok) {
      const rubric = calculateEvaluationRubric(
        submission.hintsUsedCount,
        localErrorCount,
        true,
      );
      return okResult(
        this.buildLocalSession(submission.stageId, submission.hintsUsedCount, localErrors, {
          objectiveCompleted: true,
          stars: rubric.stars,
          score: rubric.score,
          feedbackFa: EVALUATION_LOCAL_FALLBACK_FEEDBACK_FA,
          persisted: false,
        }),
      );
    }

    const server = result.data;
    const finalErrorCount = Math.max(server.grammarErrorsCount, localErrorCount);
    const finalErrors =
      server.grammarErrors.length >= localErrors.length && server.grammarErrors.length > 0
        ? server.grammarErrors
        : localErrors;

    if (!server.objectiveCompleted) {
      return okResult({
        ...server,
        objectiveCompleted: false,
        grammarErrorsCount: finalErrorCount,
        grammarErrors: finalErrors,
        calculatedStars: 0,
        score: 0,
      });
    }

    const rubric = calculateEvaluationRubric(
      submission.hintsUsedCount,
      finalErrorCount,
      true,
    );
    return okResult({
      ...server,
      objectiveCompleted: true,
      grammarErrorsCount: finalErrorCount,
      grammarErrors: finalErrors,
      calculatedStars: rubric.stars,
      score: rubric.score,
    });
  }

  private buildLocalSession(
    stageId: string,
    hintsUsedCount: number,
    grammarErrors: readonly GrammarErrorDetail[],
    override: {
      readonly objectiveCompleted: boolean;
      readonly stars: number;
      readonly score: number;
      readonly feedbackFa: string;
      /** `false` when the result was computed locally because the server call failed. */
      readonly persisted: boolean;
    },
  ): EvaluationSession {
    return {
      stageId,
      hintsUsedCount,
      grammarErrorsCount: grammarErrors.length,
      objectiveCompleted: override.objectiveCompleted,
      grammarErrors,
      calculatedStars: override.stars,
      score: override.score,
      isHighScore: false,
      // Only the server unlocks the next stage (spec 07); a local result never does.
      unlockedNextStage: false,
      feedbackFa: override.feedbackFa,
      isPersisted: override.persisted,
    };
  }
}

/** Convenience re-exports so the chat feature can seed optimistic bubbles. */
export { createAiMessage, createUserMessage };
