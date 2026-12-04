import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import { createAppError } from '@aispeaking/domain/models/error';
import type {
  PlacementEvaluationResult,
  PlacementQuestionsResponse,
} from '@aispeaking/domain/models/placement';
import type { PlacementTestRepository } from '@aispeaking/domain/repositories/placementTestRepository';
import {
  GetPlacementQuestionsUseCase,
  SubmitPlacementTestUseCase,
} from '@aispeaking/domain/usecases/placementUseCases';
import { PlacementTestScreen } from '../PlacementTestScreen.js';
import { usePlacementTestController } from '../usePlacementTestController.js';

const MOCK_QUESTIONS: PlacementQuestionsResponse = {
  sessionId: 'sess_123',
  totalQuestions: 2,
  questions: [
    {
      id: 'q1',
      questionText: 'She ___ to school every day.',
      options: ['go', 'goes', 'going', 'gone'],
      level: 'A1',
      category: 'grammar',
    },
    {
      id: 'q2',
      questionText: 'If I ___ known, I would have called you.',
      options: ['have', 'had', 'has', 'having'],
      level: 'B2',
      category: 'grammar',
    },
  ],
};

const MOCK_RESULT: PlacementEvaluationResult = {
  sessionId: 'sess_123',
  assignedLevel: 'B1',
  scorePercent: 75,
  correctCount: 1,
  wrongCount: 1,
  totalCount: 2,
  levelTitleFa: 'متوسط (Intermediate)',
  descriptionFa: 'توانایی مکالمه روزمره و درک متون عمومی را دارید.',
  reviewItems: [
    {
      questionId: 'q1',
      questionText: 'She ___ to school every day.',
      options: ['go', 'goes', 'going', 'gone'],
      selectedOption: 'goes',
      correctOption: 'goes',
      isCorrect: true,
      level: 'A1',
    },
    {
      questionId: 'q2',
      questionText: 'If I ___ known, I would have called you.',
      options: ['have', 'had', 'has', 'having'],
      selectedOption: null,
      correctOption: 'had',
      isCorrect: false,
      level: 'B2',
    },
  ],
};

function createTestHarness(repository: PlacementTestRepository, onEffect = vi.fn()) {
  function Harness() {
    const { uiState, processIntent } = usePlacementTestController({
      getPlacementQuestionsUseCase: new GetPlacementQuestionsUseCase(repository),
      submitPlacementTestUseCase: new SubmitPlacementTestUseCase(repository),
      onEffect,
    });
    return <PlacementTestScreen uiState={uiState} onIntent={processIntent} />;
  }
  return { Harness, onEffect };
}

describe('PlacementTestScreen', () => {
  it('loads questions, navigates, handles early finish, renders results and review dialog', async () => {
    const repository: PlacementTestRepository = {
      getPlacementQuestions: vi.fn().mockResolvedValue(okResult(MOCK_QUESTIONS)),
      submitPlacementTest: vi.fn().mockResolvedValue(okResult(MOCK_RESULT)),
    };

    const { Harness, onEffect } = createTestHarness(repository);
    render(<Harness />);

    expect(await screen.findByText('She ___ to school every day.')).toBeInTheDocument();
    expect(screen.getByText('سوال 1 از 2')).toBeInTheDocument();
    expect(screen.getByText('0 پاسخ‌داده‌شده')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /goes/i }));
    expect(screen.getByText('1 پاسخ‌داده‌شده')).toBeInTheDocument();

    // Trigger early finish dialog and confirm
    fireEvent.click(screen.getByRole('button', { name: 'اتمام آزمون' }));
    expect(screen.getByText('ثبت و محاسبه نتیجه آزمون')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ثبت و محاسبه نتیجه آزمون' }));

    await waitFor(() => {
      expect(repository.submitPlacementTest).toHaveBeenCalledWith({
        sessionId: 'sess_123',
        answers: { q1: 'goes' },
      });
    });

    expect(await screen.findByText('متوسط (Intermediate)')).toBeInTheDocument();
    expect(screen.getByText('75٪')).toBeInTheDocument();
    expect(onEffect).toHaveBeenCalledWith({ type: 'FINISHED', assignedLevel: 'B1' });

    // Open review dialog
    fireEvent.click(screen.getByRole('button', { name: 'مرور سوالات و پاسخ‌ها' }));
    expect(screen.getByText('مرور پاسخ‌های آزمون')).toBeInTheDocument();
    expect(screen.getByText('پاسخ صحیح')).toBeInTheDocument();
    expect(screen.getByText('پاسخ اشتباه')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'بستن' }));
    expect(screen.queryByText('مرور پاسخ‌های آزمون')).not.toBeInTheDocument();
  });

  it('shows error state and retries loading questions', async () => {
    const getPlacementQuestions = vi
      .fn()
      .mockResolvedValueOnce(errResult(createAppError('NETWORK_UNAVAILABLE', 'خطای شبکه')))
      .mockResolvedValueOnce(okResult(MOCK_QUESTIONS));

    const repository: PlacementTestRepository = {
      getPlacementQuestions,
      submitPlacementTest: vi.fn(),
    };

    const { Harness } = createTestHarness(repository);
    render(<Harness />);

    expect(await screen.findByText('خطای شبکه')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'تلاش دوباره' }));
    expect(await screen.findByText('She ___ to school every day.')).toBeInTheDocument();
  });

  it('asks confirmation before exiting an in-progress test', async () => {
    const repository: PlacementTestRepository = {
      getPlacementQuestions: vi.fn().mockResolvedValue(okResult(MOCK_QUESTIONS)),
      submitPlacementTest: vi.fn(),
    };

    const { Harness, onEffect } = createTestHarness(repository);
    render(<Harness />);

    expect(await screen.findByText('She ___ to school every day.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }));
    expect(screen.getByText('از آزمون تعیین سطح خارج میشی؟')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'خروج' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });
});
