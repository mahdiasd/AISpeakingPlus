import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { LookupDictionaryUseCase } from '@aispeaking/domain/usecases/dictionaryUseCases';
import type {
  AddLeitnerCardUseCase,
  DeleteLeitnerCardUseCase,
  GetLeitnerCardsUseCase,
  GetLeitnerReminderUseCase,
  GetLeitnerStatsUseCase,
  ReviewLeitnerCardUseCase,
  SetLeitnerReminderUseCase,
} from '@aispeaking/domain/usecases/leitnerUseCases';
import {
  applyLeitnerCardAddedToStats,
  applyLeitnerCardRemovedFromStats,
  applyLeitnerReviewToStats,
  LEITNER_GUIDE_KEY,
  LEITNER_GUIDE_STEPS,
  LEITNER_OPENED_EVENT,
  LEITNER_REVIEW_STARTED_EVENT,
  type LeitnerAnalyticsHandler,
  type LeitnerEffect,
  type LeitnerIntent,
  type LeitnerUiState,
} from './LeitnerContract.js';

const LOAD_ERROR = 'خطا در دریافت کارت‌های لایتنر. لطفاً دوباره تلاش کنید.';
const LOOKUP_ERROR = 'خطا در دریافت معنی از دیکشنری. لطفاً دوباره تلاش کنید.';
const ADD_ERROR = 'خطا در افزودن کارت. لطفاً دوباره تلاش کنید.';
const DELETE_ERROR = 'خطا در حذف کارت. لطفاً دوباره تلاش کنید.';
const REVIEW_ERROR = 'خطا در ثبت نتیجه مرور. لطفاً دوباره تلاش کنید.';
const REMINDER_ERROR = 'خطا در ذخیره ساعت یادآور. لطفاً دوباره تلاش کنید.';

export interface UseLeitnerControllerDeps {
  readonly getLeitnerCardsUseCase: GetLeitnerCardsUseCase;
  readonly getLeitnerStatsUseCase: GetLeitnerStatsUseCase;
  readonly lookupDictionaryUseCase: LookupDictionaryUseCase;
  readonly addLeitnerCardUseCase: AddLeitnerCardUseCase;
  readonly deleteLeitnerCardUseCase: DeleteLeitnerCardUseCase;
  readonly reviewLeitnerCardUseCase: ReviewLeitnerCardUseCase;
  readonly getLeitnerReminderUseCase: GetLeitnerReminderUseCase;
  readonly setLeitnerReminderUseCase: SetLeitnerReminderUseCase;
  readonly authRepository: AuthRepository;
  readonly guideRepository?: GuideRepository;
  readonly onEffect: (effect: LeitnerEffect) => void;
  readonly onAnalyticsEvent?: LeitnerAnalyticsHandler;
}

const INITIAL_STATE: LeitnerUiState = {
  isGuest: false,
  isLoading: true,
  isRefreshing: false,
  isMutating: false,
  stats: null,
  cards: [],
  activeFilter: 'due',
  errorMessage: null,
  mutationError: null,
  selectedCardId: null,
  showAddSheet: false,
  isLookingUp: false,
  lookupError: null,
  lookupEntry: null,
  addError: null,
  reminder: null,
  showReminderSheet: false,
  reminderError: null,
  reviewQueueIds: [],
  reviewIndex: 0,
  reviewRevealed: false,
  reviewPromoted: 0,
  reviewDemoted: 0,
  reviewFinished: false,
  isReviewOpen: false,
  showGuide: false,
  guideStepIndex: 0,
};

/**
 * Pure MVI controller for the `/leitner` deck screen.
 *
 * Owns the immutable {@link LeitnerUiState}, processes {@link LeitnerIntent}s and emits
 * one-shot {@link LeitnerEffect}s for navigation. Guests never issue authenticated
 * requests: the mount effect checks `AuthRepository.isLoggedIn()` first and falls back to
 * the guest prompt, while `add` / `reminder` intents route guests to `/login`.
 */
export function useLeitnerController(deps: UseLeitnerControllerDeps) {
  const [state, setState] = useState<LeitnerUiState>(INITIAL_STATE);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(state);
  stateRef.current = state;
  const isFetchingRef = useRef(false);
  const isMutatingRef = useRef(false);
  const isMountedRef = useRef(true);
  const reviewStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const repo = depsRef.current.guideRepository;
    if (
      state.isGuest ||
      state.isLoading ||
      state.stats === null ||
      !repo ||
      repo.isGuideCompleted(LEITNER_GUIDE_KEY)
    ) {
      return undefined;
    }
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setState((prev) => ({ ...prev, showGuide: true, guideStepIndex: 0 }));
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [state.isGuest, state.isLoading, state.stats]);

  const load = useCallback(async (isRefresh: boolean) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    const {
      getLeitnerCardsUseCase,
      getLeitnerStatsUseCase,
      getLeitnerReminderUseCase,
      onAnalyticsEvent,
    } = depsRef.current;

    if (!isRefresh) {
      onAnalyticsEvent?.(LEITNER_OPENED_EVENT);
    }

    setState((prev) => ({
      ...prev,
      // Full-screen spinner only while nothing is cached; refreshes stay silent.
      isLoading: prev.stats === null,
      isRefreshing: isRefresh && prev.stats !== null,
      errorMessage: null,
    }));

    try {
      const [statsResult, cardsResult, reminderResult] = await Promise.all([
        getLeitnerStatsUseCase.execute(),
        getLeitnerCardsUseCase.execute(),
        getLeitnerReminderUseCase.execute(),
      ]);

      if (!isMountedRef.current) return;

      if (!statsResult.ok || !cardsResult.ok) {
        const failure = !statsResult.ok ? statsResult.error : !cardsResult.ok ? cardsResult.error : null;
        const message = failure?.message || LOAD_ERROR;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isRefreshing: false,
          // A failed soft refresh keeps the last good deck visible.
          errorMessage: prev.stats === null ? message : prev.errorMessage,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        isRefreshing: false,
        errorMessage: null,
        stats: statsResult.data,
        cards: cardsResult.data,
        reminder: reminderResult.ok ? reminderResult.data : prev.reminder,
      }));
    } catch {
      if (!isMountedRef.current) return;
      setState((prev) => ({
        ...prev,
        isLoading: false,
        isRefreshing: false,
        errorMessage: prev.stats === null ? LOAD_ERROR : prev.errorMessage,
      }));
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const loggedIn = await depsRef.current.authRepository.isLoggedIn();
      if (!active || !isMountedRef.current) return;
      if (!loggedIn) {
        setState((prev) => ({ ...prev, isGuest: true, isLoading: false }));
        return;
      }
      setState((prev) => ({ ...prev, isGuest: false }));
      void load(false);
    })();
    return () => {
      active = false;
    };
  }, [load]);

  const requireLogin = useCallback((): boolean => {
    if (stateRef.current.isGuest) {
      depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
      return false;
    }
    return true;
  }, []);

  const lookupWord = useCallback(async (query: string) => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({
      ...prev,
      isLookingUp: true,
      lookupError: null,
      addError: null,
      lookupEntry: null,
    }));
    try {
      const result = await depsRef.current.lookupDictionaryUseCase.execute(query);
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isLookingUp: false,
          lookupError: result.error.message || LOOKUP_ERROR,
          lookupEntry: null,
        }));
        return;
      }
      setState((prev) => ({
        ...prev,
        isLookingUp: false,
        lookupError: null,
        lookupEntry: result.data,
      }));
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const addLexiconCard = useCallback(async (lexiconId: string) => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({ ...prev, isMutating: true, addError: null }));
    try {
      const result = await depsRef.current.addLeitnerCardUseCase.execute({ lexiconId });
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          addError: result.error.message || ADD_ERROR,
        }));
        return;
      }
      depsRef.current.onAnalyticsEvent?.('leitner_card_added', {});
      setState((prev) => ({
        ...prev,
        isMutating: false,
        addError: null,
        lookupError: null,
        lookupEntry: null,
        showAddSheet: false,
        cards: [...prev.cards, result.data],
        stats: applyLeitnerCardAddedToStats(prev.stats),
      }));
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const addCard = useCallback(async (customWord: string, customMeaning: string, customExample: string) => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({ ...prev, isMutating: true, addError: null }));
    try {
      const result = await depsRef.current.addLeitnerCardUseCase.execute({
        customWord,
        customMeaning,
        customExample,
      });
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          addError: result.error.message || ADD_ERROR,
        }));
        return;
      }
      depsRef.current.onAnalyticsEvent?.('leitner_card_added', {});
      setState((prev) => ({
        ...prev,
        isMutating: false,
        addError: null,
        showAddSheet: false,
        cards: [...prev.cards, result.data],
        stats: applyLeitnerCardAddedToStats(prev.stats),
      }));
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const deleteCard = useCallback(async (cardId: string) => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({ ...prev, isMutating: true, mutationError: null }));
    try {
      const result = await depsRef.current.deleteLeitnerCardUseCase.execute(cardId);
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          mutationError: result.error.message || DELETE_ERROR,
        }));
        return;
      }
      setState((prev) => {
        const removed = prev.cards.find((card) => card.id === cardId) ?? null;
        return {
          ...prev,
          isMutating: false,
          mutationError: null,
          cards: prev.cards.filter((card) => card.id !== cardId),
          stats: removed ? applyLeitnerCardRemovedFromStats(prev.stats, removed) : prev.stats,
          selectedCardId: prev.selectedCardId === cardId ? null : prev.selectedCardId,
        };
      });
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const startReview = useCallback(async () => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({ ...prev, isMutating: true, mutationError: null }));
    try {
      const result = await depsRef.current.getLeitnerCardsUseCase.execute({ dueOnly: true });
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          mutationError: result.error.message || REVIEW_ERROR,
        }));
        return;
      }
      const dueIds = result.data.map((card) => card.id);
      if (dueIds.length === 0) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          mutationError: 'فعلاً کارتی برای مرور آماده نیست. 🎉',
        }));
        return;
      }
      depsRef.current.onAnalyticsEvent?.(LEITNER_REVIEW_STARTED_EVENT, { count: dueIds.length });
      reviewStartedAtRef.current = Date.now();
      setState((prev) => ({
        ...prev,
        isMutating: false,
        mutationError: null,
        isReviewOpen: true,
        reviewQueueIds: dueIds,
        reviewIndex: 0,
        reviewRevealed: false,
        reviewPromoted: 0,
        reviewDemoted: 0,
        reviewFinished: false,
      }));
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const answerReview = useCallback(async (remembered: boolean) => {
    const current = stateRef.current;
    const cardId = current.reviewQueueIds[current.reviewIndex];
    if (cardId === undefined) return;
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    setState((prev) => ({ ...prev, isMutating: true, mutationError: null }));
    try {
      const result = await depsRef.current.reviewLeitnerCardUseCase.execute(cardId, remembered);
      if (!isMountedRef.current) return;
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          isMutating: false,
          mutationError: result.error.message || REVIEW_ERROR,
        }));
        return;
      }
      const updated = result.data;
      const nextIndexCheck = current.reviewIndex + 1;
      if (nextIndexCheck >= current.reviewQueueIds.length) {
        const durationSec = reviewStartedAtRef.current
          ? Math.max(0, Math.round((Date.now() - reviewStartedAtRef.current) / 1000))
          : 0;
        depsRef.current.onAnalyticsEvent?.('leitner_review_completed', {
          reviewed_count: nextIndexCheck,
          correct_count: current.reviewPromoted + (remembered ? 1 : 0),
          duration_sec: durationSec,
        });
        reviewStartedAtRef.current = null;
      }
      setState((prev) => {
        const previous = prev.cards.find((card) => card.id === cardId) ?? null;
        const nextIndex = prev.reviewIndex + 1;
        return {
          ...prev,
          isMutating: false,
          mutationError: null,
          cards: prev.cards.map((card) => (card.id === cardId ? updated : card)),
          stats: previous ? applyLeitnerReviewToStats(prev.stats, previous, updated) : prev.stats,
          reviewIndex: nextIndex,
          reviewRevealed: false,
          reviewPromoted: prev.reviewPromoted + (remembered ? 1 : 0),
          reviewDemoted: prev.reviewDemoted + (remembered ? 0 : 1),
          reviewFinished: nextIndex >= prev.reviewQueueIds.length,
        };
      });
    } finally {
      isMutatingRef.current = false;
    }
  }, []);

  const closeReview = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isReviewOpen: false,
      reviewFinished: false,
      reviewQueueIds: [],
      reviewIndex: 0,
      reviewRevealed: false,
      reviewPromoted: 0,
      reviewDemoted: 0,
    }));
    // Reconcile the deck and box counts with the server after the session.
    void load(true);
  }, [load]);

  const saveReminder = useCallback(
    async (hour: number, minute: number, enabled: boolean) => {
      if (isMutatingRef.current) return;
      isMutatingRef.current = true;
      setState((prev) => ({ ...prev, isMutating: true, reminderError: null }));
      try {
        const result = await depsRef.current.setLeitnerReminderUseCase.execute({
          hour,
          minute,
          enabled,
        });
        if (!isMountedRef.current) return;
        if (!result.ok) {
          setState((prev) => ({
            ...prev,
            isMutating: false,
            reminderError: result.error.message || REMINDER_ERROR,
          }));
          return;
        }
        depsRef.current.onAnalyticsEvent?.('leitner_reminder_saved', {
          hour,
          minute,
          enabled: enabled ? 1 : 0,
        });
        setState((prev) => ({
          ...prev,
          isMutating: false,
          reminderError: null,
          showReminderSheet: false,
          reminder: result.data,
        }));
      } finally {
        isMutatingRef.current = false;
      }
    },
    [],
  );

  const processIntent = useCallback(
    (intent: LeitnerIntent) => {
      switch (intent.type) {
        case 'REFRESH':
          void load(true);
          break;
        case 'BACK_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
        case 'LOGIN_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
          break;
        case 'FILTER_CHANGED':
          setState((prev) => ({ ...prev, activeFilter: intent.filter }));
          break;
        case 'CARD_OPENED':
          setState((prev) => ({ ...prev, selectedCardId: intent.cardId }));
          break;
        case 'CARD_DETAIL_CLOSED':
          setState((prev) => ({ ...prev, selectedCardId: null }));
          break;
        case 'DELETE_CARD':
          void deleteCard(intent.cardId);
          break;
        case 'ADD_CARD_OPENED':
          if (requireLogin()) {
            setState((prev) => ({
              ...prev,
              showAddSheet: true,
              isLookingUp: false,
              lookupError: null,
              lookupEntry: null,
              addError: null,
            }));
          }
          break;
        case 'ADD_CARD_DISMISSED':
          setState((prev) => ({
            ...prev,
            showAddSheet: false,
            isLookingUp: false,
            lookupError: null,
            lookupEntry: null,
            addError: null,
          }));
          break;
        case 'LOOKUP_WORD':
          void lookupWord(intent.query);
          break;
        case 'LOOKUP_RESET':
          setState((prev) => ({
            ...prev,
            lookupError: null,
            lookupEntry: null,
            addError: null,
          }));
          break;
        case 'ADD_LEXICON_CARD':
          void addLexiconCard(intent.lexiconId);
          break;
        case 'ADD_CARD_SUBMITTED':
          void addCard(intent.customWord, intent.customMeaning, intent.customExample);
          break;
        case 'REVIEW_STARTED':
          void startReview();
          break;
        case 'REVIEW_CARD_FLIPPED':
          setState((prev) => ({ ...prev, reviewRevealed: !prev.reviewRevealed }));
          break;
        case 'REVIEW_CARD_ANSWERED':
          void answerReview(intent.remembered);
          break;
        case 'REVIEW_CLOSED':
          closeReview();
          break;
        case 'REMINDER_OPENED':
          if (requireLogin()) {
            setState((prev) => ({ ...prev, showReminderSheet: true, reminderError: null }));
          }
          break;
        case 'REMINDER_DISMISSED':
          setState((prev) => ({ ...prev, showReminderSheet: false, reminderError: null }));
          break;
        case 'REMINDER_SAVED':
          void saveReminder(intent.hour, intent.minute, intent.enabled);
          break;
        case 'DISMISS_MUTATION_ERROR':
          setState((prev) => ({ ...prev, mutationError: null }));
          break;
        case 'NEXT_GUIDE_STEP':
          if (stateRef.current.guideStepIndex >= LEITNER_GUIDE_STEPS.length - 1) {
            depsRef.current.guideRepository?.markGuideCompleted(LEITNER_GUIDE_KEY);
            setState((prev) => ({ ...prev, showGuide: false, guideStepIndex: 0 }));
          } else {
            setState((prev) => ({ ...prev, guideStepIndex: prev.guideStepIndex + 1 }));
          }
          break;
        case 'PREV_GUIDE_STEP':
          setState((prev) => ({
            ...prev,
            guideStepIndex: Math.max(0, prev.guideStepIndex - 1),
          }));
          break;
        case 'MARK_GUIDE_COMPLETED':
          depsRef.current.guideRepository?.markGuideCompleted(LEITNER_GUIDE_KEY);
          setState((prev) => ({ ...prev, showGuide: false, guideStepIndex: 0 }));
          break;
      }
    },
    [
      addCard,
      addLexiconCard,
      answerReview,
      closeReview,
      deleteCard,
      load,
      lookupWord,
      requireLogin,
      saveReminder,
      startReview,
    ],
  );

  return { uiState: state, processIntent };
}
