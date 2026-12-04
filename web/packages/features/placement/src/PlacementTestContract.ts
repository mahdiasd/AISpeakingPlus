import type {
  PlacementEvaluationResult,
  PlacementQuestion,
} from '@aispeaking/domain/models/placement';

export interface PlacementTestUiState {
  readonly isLoading: boolean;
  readonly isEvaluating: boolean;
  readonly errorMessage: string | null;
  readonly sessionId: string;
  readonly questions: readonly PlacementQuestion[];
  readonly currentQuestionIndex: number;
  readonly selectedAnswers: Readonly<Record<string, string>>;
  readonly evaluationResult: PlacementEvaluationResult | null;
  readonly showReviewDialog: boolean;
  readonly showExitConfirmDialog: boolean;
  readonly showEarlyFinishDialog: boolean;
}

export function createInitialPlacementTestUiState(): PlacementTestUiState {
  return {
    isLoading: true,
    isEvaluating: false,
    errorMessage: null,
    sessionId: '',
    questions: [],
    currentQuestionIndex: 0,
    selectedAnswers: {},
    evaluationResult: null,
    showReviewDialog: false,
    showExitConfirmDialog: false,
    showEarlyFinishDialog: false,
  };
}

export type PlacementTestIntent =
  | { readonly type: 'SELECT_OPTION'; readonly questionId: string; readonly option: string }
  | { readonly type: 'PAGE_CHANGED'; readonly pageIndex: number }
  | { readonly type: 'NEXT_QUESTION' }
  | { readonly type: 'PREVIOUS_QUESTION' }
  | { readonly type: 'SUBMIT_TEST' }
  | { readonly type: 'RETRY_LOAD' }
  | { readonly type: 'RETAKE_TEST' }
  | { readonly type: 'TOGGLE_REVIEW_DIALOG' }
  | { readonly type: 'SHOW_EXIT_CONFIRM' }
  | { readonly type: 'DISMISS_EXIT_CONFIRM' }
  | { readonly type: 'CONFIRM_EXIT' }
  | { readonly type: 'SHOW_EARLY_FINISH_CONFIRM' }
  | { readonly type: 'DISMISS_EARLY_FINISH_CONFIRM' }
  | { readonly type: 'CONFIRM_EARLY_FINISH' }
  | { readonly type: 'NAVIGATE_BACK' };

export type PlacementTestEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'FINISHED'; readonly assignedLevel: string };
