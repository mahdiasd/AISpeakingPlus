import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  GetPlacementQuestionsUseCase,
  SubmitPlacementTestUseCase,
} from '@aispeaking/domain/usecases/placementUseCases';
import {
  createInitialPlacementTestUiState,
  type PlacementTestEffect,
  type PlacementTestIntent,
  type PlacementTestUiState,
} from './PlacementTestContract.js';

export interface PlacementTestControllerDeps {
  readonly getPlacementQuestionsUseCase: GetPlacementQuestionsUseCase;
  readonly submitPlacementTestUseCase: SubmitPlacementTestUseCase;
  readonly onEffect: (effect: PlacementTestEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

export function usePlacementTestController(deps: PlacementTestControllerDeps) {
  const [uiState, setUiState] = useState<PlacementTestUiState>(createInitialPlacementTestUiState);

  const depsRef = useRef(deps);
  depsRef.current = deps;

  const stateRef = useRef(uiState);
  stateRef.current = uiState;

  const loadQuestions = useCallback(async () => {
    setUiState((prev) => ({ ...prev, isLoading: true, errorMessage: null }));
    const result = await depsRef.current.getPlacementQuestionsUseCase.execute();
    if (result.ok) {
      depsRef.current.onAnalyticsEvent?.('placement_started', {
        source: 'profile',
      });
      setUiState((prev) => ({
        ...prev,
        isLoading: false,
        errorMessage: null,
        sessionId: result.data.sessionId,
        questions: result.data.questions,
        currentQuestionIndex: 0,
        selectedAnswers: {},
        showEarlyFinishDialog: false,
        evaluationResult: null,
      }));
    } else {
      const errorMsg = result.error.message.trim() || 'خطا در دریافت سوالات آزمون';
      setUiState((prev) => ({
        ...prev,
        isLoading: false,
        errorMessage: errorMsg,
      }));
    }
  }, []);

  const submitTest = useCallback(async () => {
    const current = stateRef.current;
    if (current.sessionId.trim().length === 0 || current.isEvaluating) return;

    setUiState((prev) => ({
      ...prev,
      isEvaluating: true,
      errorMessage: null,
      showEarlyFinishDialog: false,
    }));

    const result = await depsRef.current.submitPlacementTestUseCase.execute({
      sessionId: current.sessionId,
      answers: current.selectedAnswers,
    });

    if (result.ok) {
      depsRef.current.onAnalyticsEvent?.('placement_completed', {
        recommended_level: result.data.assignedLevel,
        answered_count: Object.keys(current.selectedAnswers).length,
        total_questions: current.questions.length,
        score: result.data.scorePercent,
      });
      setUiState((prev) => ({
        ...prev,
        isEvaluating: false,
        evaluationResult: result.data,
      }));
      depsRef.current.onEffect({
        type: 'FINISHED',
        assignedLevel: result.data.assignedLevel,
      });
    } else {
      const errorMsg = result.error.message.trim() || 'خطا در ارزیابی و تصحیح آزمون';
      setUiState((prev) => ({
        ...prev,
        isEvaluating: false,
        errorMessage: errorMsg,
      }));
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const processIntent = useCallback(
    (intent: PlacementTestIntent) => {
      switch (intent.type) {
        case 'SELECT_OPTION':
          setUiState((prev) => ({
            ...prev,
            selectedAnswers: {
              ...prev.selectedAnswers,
              [intent.questionId]: intent.option,
            },
          }));
          break;

        case 'PAGE_CHANGED':
          setUiState((prev) => {
            if (intent.pageIndex < 0 || intent.pageIndex >= prev.questions.length) {
              return prev;
            }
            return { ...prev, currentQuestionIndex: intent.pageIndex };
          });
          break;

        case 'NEXT_QUESTION':
          setUiState((prev) => {
            if (prev.currentQuestionIndex >= prev.questions.length - 1) return prev;
            return { ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 };
          });
          break;

        case 'PREVIOUS_QUESTION':
          setUiState((prev) => {
            if (prev.currentQuestionIndex <= 0) return prev;
            return { ...prev, currentQuestionIndex: prev.currentQuestionIndex - 1 };
          });
          break;

        case 'SUBMIT_TEST':
          void submitTest();
          break;

        case 'RETRY_LOAD':
          void loadQuestions();
          break;

        case 'RETAKE_TEST':
          setUiState((prev) => ({
            ...prev,
            evaluationResult: null,
            showReviewDialog: false,
            showEarlyFinishDialog: false,
            selectedAnswers: {},
          }));
          void loadQuestions();
          break;

        case 'TOGGLE_REVIEW_DIALOG':
          setUiState((prev) => ({ ...prev, showReviewDialog: !prev.showReviewDialog }));
          break;

        case 'SHOW_EXIT_CONFIRM':
          setUiState((prev) => ({ ...prev, showExitConfirmDialog: true }));
          break;

        case 'DISMISS_EXIT_CONFIRM':
          setUiState((prev) => ({ ...prev, showExitConfirmDialog: false }));
          break;

        case 'CONFIRM_EXIT':
          depsRef.current.onAnalyticsEvent?.('placement_abandoned', {
            answered_count: Object.keys(stateRef.current.selectedAnswers).length,
            total_questions: stateRef.current.questions.length,
          });
          setUiState((prev) => ({ ...prev, showExitConfirmDialog: false }));
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;

        case 'SHOW_EARLY_FINISH_CONFIRM':
          setUiState((prev) => ({ ...prev, showEarlyFinishDialog: true }));
          break;

        case 'DISMISS_EARLY_FINISH_CONFIRM':
          setUiState((prev) => ({ ...prev, showEarlyFinishDialog: false }));
          break;

        case 'CONFIRM_EARLY_FINISH':
          setUiState((prev) => ({ ...prev, showEarlyFinishDialog: false }));
          void submitTest();
          break;

        case 'NAVIGATE_BACK':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
      }
    },
    [loadQuestions, submitTest],
  );

  return { uiState, processIntent };
}
