export type LanguageLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface PlacementQuestion {
  readonly id: string;
  readonly questionText: string;
  readonly options: readonly string[];
  readonly level: LanguageLevel;
  readonly category: string;
}

export interface PlacementQuestionsResponse {
  readonly sessionId: string;
  readonly totalQuestions: number;
  readonly questions: readonly PlacementQuestion[];
}

export interface QuestionReviewItem {
  readonly questionId: string;
  readonly questionText: string;
  readonly options: readonly string[];
  readonly selectedOption: string | null;
  readonly correctOption: string;
  readonly isCorrect: boolean;
  readonly level: LanguageLevel;
}

export interface PlacementEvaluationResult {
  readonly sessionId: string;
  readonly assignedLevel: LanguageLevel;
  readonly scorePercent: number;
  readonly correctCount: number;
  readonly wrongCount: number;
  readonly totalCount: number;
  readonly levelTitleFa: string;
  readonly descriptionFa: string;
  readonly reviewItems: readonly QuestionReviewItem[];
}

export interface PlacementSubmission {
  readonly sessionId: string;
  readonly answers: Readonly<Record<string, string>>;
}

const VALID_LEVELS: ReadonlySet<string> = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export function parseLanguageLevel(raw: string): LanguageLevel {
  const normalized = raw.trim().toUpperCase();
  return VALID_LEVELS.has(normalized) ? (normalized as LanguageLevel) : 'A1';
}
