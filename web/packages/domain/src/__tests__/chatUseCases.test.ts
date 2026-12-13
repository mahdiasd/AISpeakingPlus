import { describe, expect, it, vi } from 'vitest';
import type { DataResult } from '../models/dataResult.js';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { ChatMessage, EvaluationSession } from '../models/chat.js';
import { createAiMessage, createUserMessage } from '../models/chat.js';
import type {
  ChatRepository,
  ChatTurnParams,
  EvaluationSubmission,
} from '../repositories/chatRepository.js';
import {
  buildChatHistory,
  calculateEvaluationRubric,
  collectLocalGrammarErrors,
  EVALUATION_INCOMPLETE_FEEDBACK_FA,
  EVALUATION_LOCAL_FALLBACK_FEEDBACK_FA,
  RequestStageHintUseCase,
  SendStageChatMessageStreamUseCase,
  SubmitStageEvaluationUseCase,
} from '../usecases/chatUseCases.js';

function makeSubmission(overrides: Partial<EvaluationSubmission> = {}): EvaluationSubmission {
  return {
    stageId: 'stage-1',
    objectiveCompleted: true,
    hintsUsedCount: 0,
    turnsCount: 3,
    grammarErrorsCount: 0,
    grammarErrors: [],
    transcript: [],
    ...overrides,
  };
}

function makeRepo(overrides: Partial<ChatRepository>): ChatRepository {
  return {
    streamChatTurn: async function* () {
      /* no-op */
    },
    sendChatTurn: vi.fn(),
    requestHint: vi.fn(),
    submitEvaluation: vi.fn(),
    ...overrides,
  } as ChatRepository;
}

describe('calculateEvaluationRubric', () => {
  it('awards 0 stars/score when the objective is not completed regardless of penalties', () => {
    expect(calculateEvaluationRubric(0, 0, false)).toEqual({ stars: 0, score: 0 });
    expect(calculateEvaluationRubric(1, 2, false)).toEqual({ stars: 0, score: 0 });
  });

  it('maps penalty thresholds to Compose-parity stars and scores', () => {
    expect(calculateEvaluationRubric(0, 0, true)).toEqual({ stars: 3, score: 100 });
    expect(calculateEvaluationRubric(1, 0, true)).toEqual({ stars: 2, score: 85 });
    expect(calculateEvaluationRubric(0, 1, true)).toEqual({ stars: 2, score: 85 });
    expect(calculateEvaluationRubric(1, 1, true)).toEqual({ stars: 1, score: 70 });
    expect(calculateEvaluationRubric(2, 1, true)).toEqual({ stars: 0, score: 50 });
    expect(calculateEvaluationRubric(0, 3, true)).toEqual({ stars: 0, score: 50 });
  });
});

describe('buildChatHistory', () => {
  const answered = { kind: 'answered', grammar: '', correctedSentence: null, hasGrammarError: false } as const;

  it('maps user and ai messages to role/content history and skips placeholders', () => {
    const messages: ChatMessage[] = [
      createUserMessage('u1', 'Hello there', answered),
      createAiMessage('a1', 'Hi! How are you?'),
      { kind: 'waiting', uid: 'w1' },
      createAiMessage('a2', ''),
    ];
    expect(buildChatHistory(messages)).toEqual([
      { role: 'User', content: 'Hello there' },
      { role: 'Model', content: 'Hi! How are you?' },
    ]);
  });

  it('excludes failed and still-sending user messages (the model never answered them)', () => {
    const messages: ChatMessage[] = [
      createUserMessage('u1', 'Hello there', answered),
      createAiMessage('a1', 'Hi!'),
      createUserMessage('u2', 'this one failed', { kind: 'failed' }),
      createUserMessage('u3', 'in flight', { kind: 'sending' }),
    ];
    expect(buildChatHistory(messages)).toEqual([
      { role: 'User', content: 'Hello there' },
      { role: 'Model', content: 'Hi!' },
    ]);
  });
});

describe('collectLocalGrammarErrors', () => {
  it('collects only answered user messages flagged as grammar errors', () => {
    const messages: ChatMessage[] = [
      createUserMessage('u1', 'I wants coffee', {
        kind: 'answered',
        grammar: 'بهتر است بگویی I want.',
        correctedSentence: 'I want coffee.',
        hasGrammarError: true,
      }),
      createUserMessage('u2', 'Perfect sentence', {
        kind: 'answered',
        grammar: '',
        correctedSentence: null,
        hasGrammarError: false,
      }),
    ];
    expect(collectLocalGrammarErrors(messages)).toEqual([
      {
        original: 'I wants coffee',
        correction: 'I want coffee.',
        explanationFa: 'بهتر است بگویی I want.',
      },
    ]);
  });
});

describe('SendStageChatMessageStreamUseCase', () => {
  it('delegates streaming to the repository', async () => {
    const params: ChatTurnParams = {
      stageId: 'stage-1',
      userMessage: null,
      history: [],
      userLevel: 'A1',
    };
    const repo = makeRepo({
      streamChatTurn: async function* () {
        yield { type: 'connected' } as const;
        yield {
          type: 'done' as const,
          payload: {
            message: 'Hi',
            translatedMessage: null,
            audioUrl: null,
            hasGrammarError: false,
            correctedSentence: null,
            grammarFeedbackFa: '',
            objectiveCompleted: true,
          },
        };
      },
    });
    const useCase = new SendStageChatMessageStreamUseCase(repo);
    const events = [];
    for await (const event of useCase.execute(params)) events.push(event.type);
    expect(events).toEqual(['connected', 'done']);
  });
});

describe('RequestStageHintUseCase', () => {
  it('forwards the flattened history and user level', async () => {
    const requestHint = vi.fn(async () => okResult({ suggestionEn: 'Sure', explanationFa: 'حتماً' }));
    const repo = makeRepo({ requestHint });
    const useCase = new RequestStageHintUseCase(repo);
    await useCase.execute(
      'stage-1',
      [createUserMessage('u1', 'hi', { kind: 'answered', grammar: '', correctedSentence: null, hasGrammarError: false })],
      'B1',
    );
    expect(requestHint).toHaveBeenCalledWith('stage-1', [{ role: 'User', content: 'hi' }], 'B1');
  });
});

describe('SubmitStageEvaluationUseCase', () => {
  it('short-circuits locally to 0 stars without calling the server when objective is incomplete', async () => {
    const submitEvaluation = vi.fn();
    const useCase = new SubmitStageEvaluationUseCase(makeRepo({ submitEvaluation }));
    const result = await useCase.execute(makeSubmission({ objectiveCompleted: false }));
    expect(submitEvaluation).not.toHaveBeenCalled();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.calculatedStars).toBe(0);
      expect(result.data.score).toBe(0);
      expect(result.data.feedbackFa).toBe(EVALUATION_INCOMPLETE_FEEDBACK_FA);
    }
  });

  it('reconciles the max of server/local grammar errors and applies the rubric on success', async () => {
    const server: EvaluationSession = {
      stageId: 'stage-1',
      hintsUsedCount: 0,
      grammarErrorsCount: 2,
      objectiveCompleted: true,
      grammarErrors: [
        { original: 'a', correction: 'b', explanationFa: 'c' },
        { original: 'd', correction: 'e', explanationFa: 'f' },
      ],
      calculatedStars: 2,
      score: 85,
      isHighScore: false,
      unlockedNextStage: true,
      feedbackFa: 'server',
    };
    const submitEvaluation = vi.fn(async () => okResult(server));
    const useCase = new SubmitStageEvaluationUseCase(makeRepo({ submitEvaluation }));
    const result = await useCase.execute(
      makeSubmission({
        hintsUsedCount: 1,
        grammarErrors: [{ original: 'x', correction: 'y', explanationFa: 'z' }],
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      // penalties = 1 hint + max(2 server, 1 local)=2 -> 0 stars / 50
      expect(result.data.grammarErrorsCount).toBe(2);
      expect(result.data.calculatedStars).toBe(0);
      expect(result.data.score).toBe(50);
    }
  });

  it('falls back to the deterministic local rubric on network failure without blocking the summary', async () => {
    const submitEvaluation = vi.fn(
      async (): Promise<DataResult<EvaluationSession>> =>
        errResult(createAppError('NETWORK_UNAVAILABLE', 'offline')),
    );
    const useCase = new SubmitStageEvaluationUseCase(makeRepo({ submitEvaluation }));
    const result = await useCase.execute(makeSubmission({ hintsUsedCount: 0 }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.calculatedStars).toBe(3);
      expect(result.data.score).toBe(100);
      expect(result.data.feedbackFa).toBe(EVALUATION_LOCAL_FALLBACK_FEEDBACK_FA);
      // The server never saw this result: it must not claim success or unlock progress.
      expect(result.data.isPersisted).toBe(false);
      expect(result.data.unlockedNextStage).toBe(false);
      expect(EVALUATION_LOCAL_FALLBACK_FEEDBACK_FA).not.toContain('با موفقیت ثبت شد');
    }
  });
});
