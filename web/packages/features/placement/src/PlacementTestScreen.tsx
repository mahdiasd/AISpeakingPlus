import { useCallback } from 'react';
import { AppBackButton, AppLoadingIndicator, GameButton, GameText } from '@aispeaking/ui';
import type { PlacementTestIntent, PlacementTestUiState } from './PlacementTestContract.js';
import { PlacementEarlyFinishDialog } from './components/PlacementEarlyFinishDialog.js';
import { PlacementExitConfirmDialog } from './components/PlacementExitConfirmDialog.js';
import { PlacementProgressBar } from './components/PlacementProgressBar.js';
import { PlacementResultView } from './components/PlacementResultView.js';
import { QuestionReviewDialog } from './components/QuestionReviewDialog.js';
import { QuestionSlideCard } from './components/QuestionSlideCard.js';
import './PlacementTestScreen.css';

export interface PlacementTestScreenProps {
  readonly uiState: PlacementTestUiState;
  readonly onIntent: (intent: PlacementTestIntent) => void;
}

export function PlacementTestScreen({ uiState, onIntent }: PlacementTestScreenProps) {
  const totalQuestions = uiState.questions.length;
  const currentQuestion = uiState.questions[uiState.currentQuestionIndex];
  const answeredCount = Object.keys(uiState.selectedAnswers).length;
  const isInProgress = totalQuestions > 0 && uiState.evaluationResult === null;
  const isLastQuestion = totalQuestions > 0 && uiState.currentQuestionIndex === totalQuestions - 1;

  const handleBackClick = useCallback(() => {
    if (uiState.evaluationResult !== null || totalQuestions === 0) {
      onIntent({ type: 'NAVIGATE_BACK' });
    } else {
      onIntent({ type: 'SHOW_EXIT_CONFIRM' });
    }
  }, [uiState.evaluationResult, totalQuestions, onIntent]);

  const handleOptionSelect = useCallback(
    (option: string) => {
      if (!currentQuestion) return;
      onIntent({
        type: 'SELECT_OPTION',
        questionId: currentQuestion.id,
        option,
      });
    },
    [currentQuestion, onIntent],
  );

  return (
    <main dir="rtl" className="placement-root">
      <header className="placement-topbar">
        <div className="placement-topbar-inner">
          <div className="placement-topbar-start">
            <AppBackButton onClick={handleBackClick} />
          </div>

          <div className="placement-topbar-title">
            <div className="placement-title-pill ai-glass-surface">
              <GameText size={16} lineHeight={22} bold align="center">
                آزمون تعیین سطح انگلیسی
              </GameText>
            </div>
          </div>

          <div className="placement-topbar-end">
            {isInProgress ? (
              <button
                type="button"
                className="placement-early-chip"
                onClick={() => onIntent({ type: 'SHOW_EARLY_FINISH_CONFIRM' })}
              >
                اتمام آزمون
              </button>
            ) : (
              <div style={{ width: '44px', height: '44px' }} aria-hidden="true" />
            )}
          </div>
        </div>
      </header>

      <div className="placement-shell">

        {uiState.isLoading ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              padding: '32px',
            }}
          >
            <AppLoadingIndicator color="var(--pt-sky)" size={38} />
            <GameText size={13} color="var(--pt-text-secondary)">
              در حال بارگذاری سوالات آزمون…
            </GameText>
          </div>
        ) : uiState.errorMessage !== null && totalQuestions === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              padding: '32px',
            }}
          >
            <GameText size={14} lineHeight={22} color="var(--pt-text-secondary)" align="center">
              {uiState.errorMessage}
            </GameText>
            <GameButton
              text="تلاش دوباره"
              onClick={() => onIntent({ type: 'RETRY_LOAD' })}
              style={{ minWidth: '200px' }}
            />
          </div>
        ) : uiState.evaluationResult !== null ? (
          <PlacementResultView
            result={uiState.evaluationResult}
            onReviewClick={() => onIntent({ type: 'TOGGLE_REVIEW_DIALOG' })}
            onRetakeClick={() => onIntent({ type: 'RETAKE_TEST' })}
            onFinishClick={() => onIntent({ type: 'NAVIGATE_BACK' })}
          />
        ) : currentQuestion ? (
          <>
            <PlacementProgressBar
              currentIndex={uiState.currentQuestionIndex}
              totalQuestions={totalQuestions}
              answeredCount={answeredCount}
            />

            {uiState.errorMessage !== null ? (
              <div style={{ padding: '4px 20px' }}>
                <GameText size={13} color="#ef4444" align="center">
                  {uiState.errorMessage}
                </GameText>
              </div>
            ) : null}

            <QuestionSlideCard
              questionIndex={uiState.currentQuestionIndex}
              question={currentQuestion}
              selectedOption={uiState.selectedAnswers[currentQuestion.id]}
              onOptionSelected={handleOptionSelect}
            />

            <div className="placement-bottom-bar">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                }}
              >
                {uiState.currentQuestionIndex > 0 ? (
                  <div style={{ flex: 1 }}>
                    <GameButton
                      text="قبلی"
                      variant="glass"
                      fullWidth
                      onClick={() => onIntent({ type: 'PREVIOUS_QUESTION' })}
                    />
                  </div>
                ) : null}

                <div style={{ flex: uiState.currentQuestionIndex > 0 ? 1.6 : 1 }}>
                  {isLastQuestion ? (
                    <GameButton
                      text={uiState.isEvaluating ? 'در حال تصحیح…' : 'ثبت و مشاهده نتیجه'}
                      fullWidth
                      disabled={uiState.isEvaluating}
                      loading={uiState.isEvaluating}
                      onClick={() => onIntent({ type: 'SUBMIT_TEST' })}
                    />
                  ) : (
                    <GameButton
                      text="بعدی"
                      fullWidth
                      onClick={() => onIntent({ type: 'NEXT_QUESTION' })}
                    />
                  )}
                </div>
              </div>

              {!isLastQuestion ? (
                <button
                  type="button"
                  className="placement-early-link"
                  onClick={() => onIntent({ type: 'SHOW_EARLY_FINISH_CONFIRM' })}
                >
                  نمی‌تونی به بقیه سوالات جواب بدی؟ اتمام آزمون
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <PlacementEarlyFinishDialog
        visible={uiState.showEarlyFinishDialog}
        onConfirmFinish={() => onIntent({ type: 'CONFIRM_EARLY_FINISH' })}
        onDismiss={() => onIntent({ type: 'DISMISS_EARLY_FINISH_CONFIRM' })}
      />

      <PlacementExitConfirmDialog
        visible={uiState.showExitConfirmDialog}
        onConfirmExit={() => onIntent({ type: 'CONFIRM_EXIT' })}
        onDismiss={() => onIntent({ type: 'DISMISS_EXIT_CONFIRM' })}
      />

      {uiState.evaluationResult !== null ? (
        <QuestionReviewDialog
          visible={uiState.showReviewDialog}
          reviewItems={uiState.evaluationResult.reviewItems}
          onDismiss={() => onIntent({ type: 'TOGGLE_REVIEW_DIALOG' })}
        />
      ) : null}
    </main>
  );
}
