import type {
  EvaluationSession,
  GrammarErrorDetail,
  HintSuggestion,
  StageChatTurnResult,
} from '@aispeaking/domain/models/chat';
import type {
  EvaluationResponseDto,
  HintResponseDto,
  StageChatResponseDto,
  StageChatStreamDonePayloadDto,
} from '../dto/chatDto.js';

/** Normalizes an optional string to `null` when blank/absent. */
function nullableText(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Maps an SSE `text_done`/`done` payload (snake_case) to the domain turn result. */
export function mapStreamDonePayloadToDomain(
  dto: StageChatStreamDonePayloadDto,
): StageChatTurnResult {
  return {
    message: dto.message ?? '',
    translatedMessage: nullableText(dto.translated_message),
    audioUrl: nullableText(dto.audio_url),
    hasGrammarError: dto.has_grammar_error === true,
    correctedSentence: nullableText(dto.corrected_sentence),
    grammarFeedbackFa: dto.grammar_feedback_fa ?? '',
    objectiveCompleted: dto.objective_completed === true,
  };
}

/** Maps the non-streaming `StageChatResponse` (camelCase) to the domain turn result. */
export function mapStageChatResponseToDomain(dto: StageChatResponseDto): StageChatTurnResult {
  return {
    message: dto.message ?? '',
    translatedMessage: nullableText(dto.translatedMessage),
    audioUrl: nullableText(dto.audioUrl),
    hasGrammarError: dto.hasGrammarError === true,
    correctedSentence: nullableText(dto.correctedSentence),
    grammarFeedbackFa: dto.grammarFeedbackFa ?? '',
    objectiveCompleted: dto.objectiveCompleted === true,
  };
}

/** Maps a `HintResponse` to the domain hint suggestion. */
export function mapHintResponseToDomain(dto: HintResponseDto): HintSuggestion {
  return {
    suggestionEn: dto.suggestionEn ?? '',
    explanationFa: dto.explanationFa ?? '',
  };
}

/** Maps an `EvaluationResponse` to the domain evaluation session. */
export function mapEvaluationResponseToDomain(dto: EvaluationResponseDto): EvaluationSession {
  const grammarErrors: GrammarErrorDetail[] = dto.grammarErrors.map((item) => ({
    original: item.original,
    correction: item.correction,
    explanationFa: item.explanationFa,
  }));
  return {
    stageId: dto.stageId,
    hintsUsedCount: dto.hintsUsedCount,
    grammarErrorsCount: dto.grammarErrorsCount,
    objectiveCompleted: dto.objectiveCompleted,
    grammarErrors,
    calculatedStars: dto.starsEarned,
    score: dto.score,
    isHighScore: dto.isHighScore,
    unlockedNextStage: dto.unlockedNextStage,
    feedbackFa: dto.feedbackFa ?? '',
  };
}
