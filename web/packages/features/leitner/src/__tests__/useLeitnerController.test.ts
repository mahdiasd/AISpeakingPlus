import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { LeitnerCard, LeitnerReminder, LeitnerStats } from '@aispeaking/domain/models/leitner';
import { createAppError } from '@aispeaking/domain/models/error';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  AddLeitnerCardUseCase,
  DeleteLeitnerCardUseCase,
  GetLeitnerCardsUseCase,
  GetLeitnerReminderUseCase,
  GetLeitnerStatsUseCase,
  ReviewLeitnerCardUseCase,
  SetLeitnerReminderUseCase,
} from '@aispeaking/domain/usecases/leitnerUseCases';
import type { LeitnerEffect } from '../LeitnerContract.js';
import { useLeitnerController, type UseLeitnerControllerDeps } from '../useLeitnerController.js';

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

function makeStats(overrides: Partial<LeitnerStats> = {}): LeitnerStats {
  return { totalCards: 0, dueCards: 0, boxCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, ...overrides };
}

type ExecuteMock = ReturnType<typeof vi.fn>;

function createDeps(options: {
  readonly isLoggedIn?: boolean;
  readonly stats?: LeitnerStats;
  readonly cards?: readonly LeitnerCard[];
  readonly reminder?: LeitnerReminder;
  readonly statsError?: boolean;
} = {}) {
  const stats = options.stats ?? makeStats();
  const cards = options.cards ?? [];

  const getStatsExecute: ExecuteMock = vi.fn(async () =>
    options.statsError
      ? errResult(createAppError('NETWORK_UNAVAILABLE', 'خطای شبکه'))
      : okResult(stats),
  );
  const getCardsExecute: ExecuteMock = vi.fn(
    async (query?: { dueOnly?: boolean }) => okResult(query?.dueOnly ? cards : cards),
  );
  const addExecute: ExecuteMock = vi.fn();
  const deleteExecute: ExecuteMock = vi.fn();
  const reviewExecute: ExecuteMock = vi.fn();
  const getReminderExecute: ExecuteMock = vi.fn(async () =>
    okResult(options.reminder ?? { reminderTime: '20:00', enabled: true }),
  );
  const setReminderExecute: ExecuteMock = vi.fn();

  const onEffect = vi.fn<(effect: LeitnerEffect) => void>();
  const onAnalyticsEvent = vi.fn();
  const isLoggedIn = vi.fn(async () => options.isLoggedIn ?? true);

  const deps: UseLeitnerControllerDeps = {
    getLeitnerCardsUseCase: { execute: getCardsExecute } as unknown as GetLeitnerCardsUseCase,
    getLeitnerStatsUseCase: { execute: getStatsExecute } as unknown as GetLeitnerStatsUseCase,
    addLeitnerCardUseCase: { execute: addExecute } as unknown as AddLeitnerCardUseCase,
    deleteLeitnerCardUseCase: {
      execute: deleteExecute,
    } as unknown as DeleteLeitnerCardUseCase,
    reviewLeitnerCardUseCase: {
      execute: reviewExecute,
    } as unknown as ReviewLeitnerCardUseCase,
    getLeitnerReminderUseCase: {
      execute: getReminderExecute,
    } as unknown as GetLeitnerReminderUseCase,
    setLeitnerReminderUseCase: {
      execute: setReminderExecute,
    } as unknown as SetLeitnerReminderUseCase,
    authRepository: { isLoggedIn } as unknown as AuthRepository,
    onEffect,
    onAnalyticsEvent,
  };

  return {
    deps,
    getStatsExecute,
    getCardsExecute,
    addExecute,
    deleteExecute,
    reviewExecute,
    getReminderExecute,
    setReminderExecute,
    onEffect,
    onAnalyticsEvent,
    isLoggedIn,
  };
}

const flush = () => act(async () => {});

describe('useLeitnerController', () => {
  it('loads stats, cards and reminder on mount for authenticated users and fires leitner_opened', async () => {
    const card = makeCard();
    const { deps, getStatsExecute, getCardsExecute, getReminderExecute, onAnalyticsEvent } = createDeps({
      stats: makeStats({ totalCards: 1, dueCards: 1, boxCounts: { 1: 1 } }),
      cards: [card],
    });

    const { result } = renderHook(() => useLeitnerController(deps));

    await waitFor(() => {
      expect(result.current.uiState.isLoading).toBe(false);
    });

    expect(result.current.uiState.isGuest).toBe(false);
    expect(result.current.uiState.stats?.totalCards).toBe(1);
    expect(result.current.uiState.cards).toHaveLength(1);
    expect(result.current.uiState.reminder?.reminderTime).toBe('20:00');
    expect(getStatsExecute).toHaveBeenCalledTimes(1);
    expect(getCardsExecute).toHaveBeenCalledTimes(1);
    expect(getReminderExecute).toHaveBeenCalledTimes(1);
    expect(onAnalyticsEvent).toHaveBeenCalledWith('leitner_opened');
  });

  it('never issues authenticated requests in guest mode', async () => {
    const { deps, getStatsExecute, getCardsExecute, getReminderExecute } = createDeps({
      isLoggedIn: false,
    });

    const { result } = renderHook(() => useLeitnerController(deps));

    await waitFor(() => {
      expect(result.current.uiState.isGuest).toBe(true);
    });

    expect(result.current.uiState.isLoading).toBe(false);
    expect(getStatsExecute).not.toHaveBeenCalled();
    expect(getCardsExecute).not.toHaveBeenCalled();
    expect(getReminderExecute).not.toHaveBeenCalled();
  });

  it('switches the active filter on FILTER_CHANGED', async () => {
    const { deps } = createDeps({ cards: [makeCard()] });
    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'FILTER_CHANGED', filter: 3 });
    });

    expect(result.current.uiState.activeFilter).toBe(3);
  });

  it('adds a custom card and bumps the totals', async () => {
    const created = makeCard({ id: 'new-card' });
    const { deps, addExecute } = createDeps({ stats: makeStats({ totalCards: 0, dueCards: 0 }) });
    addExecute.mockResolvedValue(okResult(created));

    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'ADD_CARD_OPENED' });
    });
    expect(result.current.uiState.showAddSheet).toBe(true);

    act(() => {
      result.current.processIntent({
        type: 'ADD_CARD_SUBMITTED',
        customWord: 'perseverance',
        customMeaning: 'پشتکار',
        customExample: '',
      });
    });

    await waitFor(() => expect(result.current.uiState.cards).toHaveLength(1));
    expect(addExecute).toHaveBeenCalledWith({
      customWord: 'perseverance',
      customMeaning: 'پشتکار',
      customExample: '',
    });
    expect(result.current.uiState.showAddSheet).toBe(false);
    expect(result.current.uiState.stats?.totalCards).toBe(1);
    expect(result.current.uiState.stats?.boxCounts[1]).toBe(1);
  });

  it('keeps the add sheet open and surfaces a Persian error on failure', async () => {
    const { deps, addExecute } = createDeps();
    addExecute.mockResolvedValue(
      errResult(createAppError('BAD_REQUEST', 'واژه باید فقط شامل حروف انگلیسی باشد.')),
    );

    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'ADD_CARD_OPENED' });
      result.current.processIntent({
        type: 'ADD_CARD_SUBMITTED',
        customWord: 'سلام',
        customMeaning: '',
        customExample: '',
      });
    });

    await waitFor(() => {
      expect(result.current.uiState.addError).toBe('واژه باید فقط شامل حروف انگلیسی باشد.');
    });
    expect(result.current.uiState.showAddSheet).toBe(true);
  });

  it('routes guest add/reminder intents to login instead of opening sheets', async () => {
    const { deps, onEffect } = createDeps({ isLoggedIn: false });
    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isGuest).toBe(true));

    act(() => {
      result.current.processIntent({ type: 'ADD_CARD_OPENED' });
      result.current.processIntent({ type: 'REMINDER_OPENED' });
    });

    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_LOGIN' });
    expect(result.current.uiState.showAddSheet).toBe(false);
    expect(result.current.uiState.showReminderSheet).toBe(false);
  });

  it('deletes a card, closes its detail modal and reduces the statistics', async () => {
    const card = makeCard({ id: 'card-1', boxNumber: 2, nextReviewAt: '2026-12-01T00:00:00Z' });
    const { deps, deleteExecute } = createDeps({
      stats: makeStats({ totalCards: 1, dueCards: 1, boxCounts: { 2: 1 } }),
      cards: [card],
    });
    deleteExecute.mockResolvedValue(okResult(true));

    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'CARD_OPENED', cardId: 'card-1' });
    });
    expect(result.current.uiState.selectedCardId).toBe('card-1');

    act(() => {
      result.current.processIntent({ type: 'DELETE_CARD', cardId: 'card-1' });
    });

    await waitFor(() => expect(result.current.uiState.cards).toHaveLength(0));
    expect(result.current.uiState.selectedCardId).toBeNull();
    expect(result.current.uiState.stats?.totalCards).toBe(0);
    expect(result.current.uiState.stats?.dueCards).toBe(0);
  });

  it('runs a full review session: launches due cards, records answers and finishes with counters', async () => {
    const due = [makeCard({ id: 'a' }), makeCard({ id: 'b' })];
    const { deps, getCardsExecute, reviewExecute } = createDeps({
      stats: makeStats({ totalCards: 2, dueCards: 2, boxCounts: { 1: 2 } }),
      cards: due,
    });
    getCardsExecute.mockImplementation(async (query?: { dueOnly?: boolean }) =>
      okResult(query?.dueOnly ? due : due),
    );
    reviewExecute
      .mockResolvedValueOnce(
        okResult(makeCard({ id: 'a', boxNumber: 2, nextReviewAt: '2026-12-20T00:00:00Z' })),
      )
      .mockResolvedValueOnce(
        okResult(makeCard({ id: 'b', boxNumber: 1, nextReviewAt: '2026-12-20T00:00:00Z' })),
      );

    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'REVIEW_STARTED' });
    });

    await waitFor(() => expect(result.current.uiState.isReviewOpen).toBe(true));
    expect(result.current.uiState.reviewQueueIds).toEqual(['a', 'b']);

    act(() => {
      result.current.processIntent({ type: 'REVIEW_CARD_FLIPPED' });
    });
    expect(result.current.uiState.reviewRevealed).toBe(true);

    act(() => {
      result.current.processIntent({ type: 'REVIEW_CARD_ANSWERED', remembered: true });
    });
    await waitFor(() => expect(result.current.uiState.reviewIndex).toBe(1));
    expect(result.current.uiState.reviewPromoted).toBe(1);
    expect(result.current.uiState.reviewRevealed).toBe(false);
    expect(result.current.uiState.isReviewOpen).toBe(true);

    act(() => {
      result.current.processIntent({ type: 'REVIEW_CARD_ANSWERED', remembered: false });
    });
    await waitFor(() => expect(result.current.uiState.reviewFinished).toBe(true));
    expect(result.current.uiState.reviewDemoted).toBe(1);
    expect(result.current.uiState.stats?.boxCounts[2]).toBe(1);

    act(() => {
      result.current.processIntent({ type: 'REVIEW_CLOSED' });
    });
    expect(result.current.uiState.isReviewOpen).toBe(false);
    expect(result.current.uiState.reviewQueueIds).toEqual([]);
  });

  it('saves the daily reminder and closes the sheet', async () => {
    const { deps, setReminderExecute } = createDeps();
    setReminderExecute.mockResolvedValue(okResult({ reminderTime: '21:05', enabled: false }));

    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'REMINDER_OPENED' });
    });
    expect(result.current.uiState.showReminderSheet).toBe(true);

    act(() => {
      result.current.processIntent({ type: 'REMINDER_SAVED', hour: 21, minute: 5, enabled: false });
    });

    await waitFor(() => expect(result.current.uiState.showReminderSheet).toBe(false));
    expect(setReminderExecute).toHaveBeenCalledWith({ hour: 21, minute: 5, enabled: false });
    expect(result.current.uiState.reminder).toEqual({ reminderTime: '21:05', enabled: false });
  });

  it('surfaces a load error and retries via REFRESH', async () => {
    const { deps, getStatsExecute, getCardsExecute } = createDeps({ statsError: true });
    const { result } = renderHook(() => useLeitnerController(deps));

    await waitFor(() => {
      expect(result.current.uiState.errorMessage).not.toBeNull();
    });
    expect(result.current.uiState.isLoading).toBe(false);
    expect(result.current.uiState.stats).toBeNull();

    act(() => {
      result.current.processIntent({ type: 'REFRESH' });
    });
    await flush();

    expect(getStatsExecute.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(getCardsExecute.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('emits NAVIGATE_BACK on BACK_CLICKED', async () => {
    const { deps, onEffect } = createDeps();
    const { result } = renderHook(() => useLeitnerController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    act(() => {
      result.current.processIntent({ type: 'BACK_CLICKED' });
    });

    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });
});
