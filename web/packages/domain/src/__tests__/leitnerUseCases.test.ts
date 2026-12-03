import { describe, expect, it, vi } from 'vitest';
import { createAppError } from '../models/error.js';
import { errResult, okResult } from '../models/dataResult.js';
import type { LeitnerCard, LeitnerReminder } from '../models/leitner.js';
import {
  formatLeitnerTime,
  isLeitnerCardDue,
  parseLeitnerTime,
  resolveLeitnerBox,
} from '../models/leitner.js';
import type { LeitnerRepository } from '../repositories/leitnerRepository.js';
import {
  AddLeitnerCardUseCase,
  DeleteLeitnerCardUseCase,
  GetDueCardsCountUseCase,
  GetLeitnerCardsUseCase,
  GetLeitnerReminderUseCase,
  GetLeitnerStatsUseCase,
  isLatinLeitnerWord,
  LEITNER_MEANING_VALIDATION_MESSAGE,
  LEITNER_WORD_VALIDATION_MESSAGE,
  ReviewLeitnerCardUseCase,
  SetLeitnerReminderUseCase,
} from '../usecases/leitnerUseCases.js';

function makeCard(overrides: Partial<LeitnerCard> = {}): LeitnerCard {
  return {
    id: 'card-1',
    userId: 'user-1',
    lexiconId: null,
    customWord: 'perseverance',
    customMeaning: 'پشتکار',
    customExample: null,
    customAudioUrl: null,
    boxNumber: 1,
    reviewCount: 0,
    lastReviewedAt: null,
    nextReviewAt: '2026-12-03T00:00:00Z',
    createdAt: '2026-12-03T00:00:00Z',
    headword: 'perseverance',
    phonetic: '/ˌpɜːsəˈvɪərəns/',
    partOfSpeech: 'noun',
    meaningFa: 'پشتکار',
    exampleEn: null,
    exampleFa: null,
    audioUrl: null,
    ...overrides,
  };
}

function createRepo(overrides: Partial<LeitnerRepository> = {}): LeitnerRepository {
  return {
    getDueCardsSummary: vi.fn(),
    getStats: vi.fn(),
    getCards: vi.fn(),
    addCard: vi.fn(),
    deleteCard: vi.fn(),
    reviewCard: vi.fn(),
    getReminderTime: vi.fn(),
    setReminderTime: vi.fn(),
    ...overrides,
  };
}

describe('Leitner domain helpers', () => {
  it('clamps server box numbers into the 1..5 range', () => {
    expect(resolveLeitnerBox(0)).toBe(1);
    expect(resolveLeitnerBox(1)).toBe(1);
    expect(resolveLeitnerBox(3)).toBe(3);
    expect(resolveLeitnerBox(5)).toBe(5);
    expect(resolveLeitnerBox(9)).toBe(5);
    expect(resolveLeitnerBox(Number.NaN)).toBe(1);
  });

  it('detects cards that are due for review', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    expect(isLeitnerCardDue(makeCard({ nextReviewAt: '2026-12-09T12:00:00Z' }), now)).toBe(true);
    expect(isLeitnerCardDue(makeCard({ nextReviewAt: '2026-12-11T12:00:00Z' }), now)).toBe(false);
    expect(isLeitnerCardDue(makeCard({ nextReviewAt: 'not-a-date' }), now)).toBe(false);
  });

  it('formats and parses HH:mm reminder strings', () => {
    expect(formatLeitnerTime(20, 30)).toBe('20:30');
    expect(formatLeitnerTime(0, 5)).toBe('00:05');
    expect(parseLeitnerTime('21:15')).toEqual({ hour: 21, minute: 15 });
    expect(parseLeitnerTime('bogus')).toEqual({ hour: 20, minute: 0 });
  });

  it('validates English headwords', () => {
    expect(isLatinLeitnerWord('perseverance')).toBe(true);
    expect(isLatinLeitnerWord("don't")).toBe(true);
    expect(isLatinLeitnerWord('take-off')).toBe(true);
    expect(isLatinLeitnerWord('12345')).toBe(false);
    expect(isLatinLeitnerWord('سلام')).toBe(false);
    expect(isLatinLeitnerWord('')).toBe(false);
  });
});

describe('GetDueCardsCountUseCase', () => {
  it('returns the due card count from the summary', async () => {
    const repo = createRepo({
      getDueCardsSummary: vi.fn(async () => okResult({ totalCards: 10, dueCards: 4, boxCounts: {} })),
    });
    await expect(new GetDueCardsCountUseCase(repo).execute()).resolves.toEqual(okResult(4));
  });
});

describe('GetLeitnerStatsUseCase / GetLeitnerCardsUseCase', () => {
  it('forwards to the repository', async () => {
    const stats = { totalCards: 3, dueCards: 2, boxCounts: { 1: 3 } };
    const getStats = vi.fn(async () => okResult(stats));
    const getCards = vi.fn(async () => okResult([makeCard()]));
    const repo = createRepo({ getStats, getCards });

    await expect(new GetLeitnerStatsUseCase(repo).execute()).resolves.toEqual(okResult(stats));
    await new GetLeitnerCardsUseCase(repo).execute({ box: 2, dueOnly: true });
    expect(getCards).toHaveBeenCalledWith({ box: 2, dueOnly: true });
  });
});

describe('AddLeitnerCardUseCase', () => {
  it('rejects non-English words with a Persian validation message', async () => {
    const addCard = vi.fn();
    const repo = createRepo({ addCard });
    const result = await new AddLeitnerCardUseCase(repo).execute({
      customWord: 'سلام',
      customMeaning: 'x',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe(LEITNER_WORD_VALIDATION_MESSAGE);
    expect(addCard).not.toHaveBeenCalled();
  });

  it('rejects an empty meaning', async () => {
    const addCard = vi.fn();
    const repo = createRepo({ addCard });
    const result = await new AddLeitnerCardUseCase(repo).execute({
      customWord: 'perseverance',
      customMeaning: '   ',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe(LEITNER_MEANING_VALIDATION_MESSAGE);
  });

  it('trims and forwards a valid custom card', async () => {
    const addCard = vi.fn(async () => okResult(makeCard()));
    const repo = createRepo({ addCard });
    await new AddLeitnerCardUseCase(repo).execute({
      customWord: '  perseverance  ',
      customMeaning: '  پشتکار  ',
      customExample: '  ',
    });
    expect(addCard).toHaveBeenCalledWith({
      customWord: 'perseverance',
      customMeaning: 'پشتکار',
      customExample: null,
      lexiconId: null,
    });
  });
});

describe('DeleteLeitnerCardUseCase / ReviewLeitnerCardUseCase', () => {
  it('rejects blank ids', async () => {
    const repo = createRepo();
    await expect(new DeleteLeitnerCardUseCase(repo).execute('  ')).resolves.toMatchObject({ ok: false });
    await expect(new ReviewLeitnerCardUseCase(repo).execute('', true)).resolves.toMatchObject({ ok: false });
  });

  it('forwards review results', async () => {
    const reviewCard = vi.fn(async () => okResult(makeCard({ boxNumber: 2 })));
    const repo = createRepo({ reviewCard });
    await new ReviewLeitnerCardUseCase(repo).execute('card-1', true);
    expect(reviewCard).toHaveBeenCalledWith('card-1', true);
  });
});

describe('Get/SetLeitnerReminderUseCase', () => {
  it('reads the reminder', async () => {
    const reminder: LeitnerReminder = { reminderTime: '20:00', enabled: true };
    const repo = createRepo({ getReminderTime: vi.fn(async () => okResult(reminder)) });
    await expect(new GetLeitnerReminderUseCase(repo).execute()).resolves.toEqual(okResult(reminder));
  });

  it('rejects out-of-range hours and minutes', async () => {
    const repo = createRepo();
    await expect(
      new SetLeitnerReminderUseCase(repo).execute({ hour: 24, minute: 0, enabled: true }),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      new SetLeitnerReminderUseCase(repo).execute({ hour: 10, minute: 60, enabled: true }),
    ).resolves.toMatchObject({ ok: false });
  });

  it('forwards a valid reminder', async () => {
    const setReminderTime = vi.fn(async () => okResult({ reminderTime: '20:30', enabled: true }));
    const repo = createRepo({ setReminderTime });
    await new SetLeitnerReminderUseCase(repo).execute({ hour: 20, minute: 30, enabled: true });
    expect(setReminderTime).toHaveBeenCalledWith({ hour: 20, minute: 30, enabled: true });
  });
});

describe('repository error propagation', () => {
  it('surfaces repository errors unchanged', async () => {
    const repo = createRepo({
      getDueCardsSummary: vi.fn(async () => errResult(createAppError('UNAUTHORIZED', 'نشست منقضی'))),
    });
    const result = await new GetDueCardsCountUseCase(repo).execute();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe('UNAUTHORIZED');
  });
});
