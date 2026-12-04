import {
  parseLanguageLevel,
  type PlacementEvaluationResult,
  type PlacementQuestion,
  type PlacementQuestionsResponse,
  type QuestionReviewItem,
} from '@aispeaking/domain/models/placement';
import type {
  PlacementEvaluationResponseServerDto,
  PlacementQuestionServerDto,
  PlacementQuestionsResponseServerDto,
  QuestionReviewServerDto,
} from '../dto/placementDto.js';

function mapPlacementQuestionDtoToDomain(dto: PlacementQuestionServerDto): PlacementQuestion {
  return {
    id: dto.id,
    questionText: dto.questionText,
    options: dto.options,
    level: parseLanguageLevel(dto.level),
    category: dto.category ?? 'grammar',
  };
}

export function mapPlacementQuestionsDtoToDomain(
  dto: PlacementQuestionsResponseServerDto,
): PlacementQuestionsResponse {
  return {
    sessionId: dto.sessionId,
    totalQuestions: dto.totalQuestions,
    questions: dto.questions.map(mapPlacementQuestionDtoToDomain),
  };
}

function mapQuestionReviewDtoToDomain(dto: QuestionReviewServerDto): QuestionReviewItem {
  return {
    questionId: dto.questionId,
    questionText: dto.questionText,
    options: dto.options,
    selectedOption: dto.selectedOption ?? null,
    correctOption: dto.correctOption,
    isCorrect: dto.isCorrect,
    level: parseLanguageLevel(dto.level),
  };
}

export function mapPlacementEvaluationDtoToDomain(
  dto: PlacementEvaluationResponseServerDto,
): PlacementEvaluationResult {
  return {
    sessionId: dto.sessionId,
    assignedLevel: parseLanguageLevel(dto.assignedLevel),
    scorePercent: dto.scorePercent,
    correctCount: dto.correctCount,
    wrongCount: dto.wrongCount,
    totalCount: dto.totalCount ?? 20,
    levelTitleFa: dto.levelTitleFa,
    descriptionFa: dto.descriptionFa,
    reviewItems: dto.reviewItems.map(mapQuestionReviewDtoToDomain),
  };
}
