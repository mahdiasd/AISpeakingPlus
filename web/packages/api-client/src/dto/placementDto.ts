export interface PlacementQuestionServerDto {
  readonly id: string;
  readonly questionText: string;
  readonly options: readonly string[];
  readonly level: string;
  readonly category?: string;
}

export interface PlacementQuestionsResponseServerDto {
  readonly sessionId: string;
  readonly totalQuestions: number;
  readonly questions: readonly PlacementQuestionServerDto[];
}

export interface PlacementSubmitRequestServerDto {
  readonly sessionId: string;
  readonly answers: Readonly<Record<string, string>>;
}

export interface QuestionReviewServerDto {
  readonly questionId: string;
  readonly questionText: string;
  readonly options: readonly string[];
  readonly selectedOption?: string | null;
  readonly correctOption: string;
  readonly isCorrect: boolean;
  readonly level: string;
}

export interface PlacementEvaluationResponseServerDto {
  readonly sessionId: string;
  readonly assignedLevel: string;
  readonly scorePercent: number;
  readonly correctCount: number;
  readonly wrongCount: number;
  readonly totalCount?: number;
  readonly levelTitleFa: string;
  readonly descriptionFa: string;
  readonly reviewItems: readonly QuestionReviewServerDto[];
}
