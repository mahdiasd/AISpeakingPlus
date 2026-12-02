import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { AccessTier, Stage } from '@aispeaking/domain/models/stage';
import type { SendOtpUseCase, VerifyOtpUseCase } from '@aispeaking/domain/usecases/authUseCases';
import type { GetJourneyLeaderboardUseCase } from '@aispeaking/domain/usecases/leaderboardUseCases';
import type { GetDueCardsCountUseCase } from '@aispeaking/domain/usecases/leitnerUseCases';
import type { GetCurrentAccessTierUseCase } from '@aispeaking/domain';
import type {
  GetHomeStagesUseCase,
  GetStageDetailUseCase,
  SyncGuestProgressUseCase,
} from '@aispeaking/domain/usecases/stageUseCases';
import type { CheckSubscriptionStatusUseCase } from '@aispeaking/domain/usecases/subscriptionUseCases';
import type { HomeEffect, HomeIntent, HomeUiState } from './HomeContract.js';

const GUIDE_KEY = 'journey_map';

export interface UseHomeControllerDeps {
  readonly getHomeStagesUseCase: GetHomeStagesUseCase;
  readonly getStageDetailUseCase: GetStageDetailUseCase;
  readonly getCurrentAccessTierUseCase: GetCurrentAccessTierUseCase;
  readonly checkSubscriptionStatusUseCase: CheckSubscriptionStatusUseCase;
  readonly getDueCardsCountUseCase: GetDueCardsCountUseCase;
  readonly getJourneyLeaderboardUseCase: GetJourneyLeaderboardUseCase;
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly authRepository: AuthRepository;
  readonly guideRepository: GuideRepository;
  readonly initialStageId?: string | null;
  readonly onEffect: (effect: HomeEffect) => void;
}

function deriveCurrentStage(
  stagesBuffer: readonly Stage[],
  viewingStage: Stage | null,
): Stage | null {
  if (viewingStage) return viewingStage;
  if (stagesBuffer.length === 0) return null;
  const firstUncompleted = stagesBuffer.find((stage) => (stage.userProgress?.stars ?? 0) === 0);
  return firstUncompleted ?? stagesBuffer[stagesBuffer.length - 1] ?? null;
}

function deriveAllStagesCompleted(
  isLoading: boolean,
  totalStages: number,
  completedStagesCount: number,
  hasMoreUpcoming: boolean,
  currentStage: Stage | null,
  viewingStage: Stage | null,
): boolean {
  if (isLoading || viewingStage !== null || totalStages <= 0 || hasMoreUpcoming) {
    return false;
  }
  return (
    completedStagesCount >= totalStages &&
    currentStage !== null &&
    (currentStage.userProgress?.stars ?? 0) > 0
  );
}

type HomeControllerState = Omit<
  HomeUiState,
  'currentStage' | 'isViewingPastStage' | 'isAllStagesCompleted'
>;

const INITIAL_STATE: HomeControllerState = {
  isLoading: true,
  errorMessage: null,
  stagesBuffer: [],
  totalStages: 0,
  completedStagesCount: 0,
  totalStarsEarned: 0,
  hasMoreUpcoming: false,
  currentTier: 'GUEST',
  remainingDays: 0,
  userAvatarUrl: null,
  dueLeitnerCardsCount: 0,
  viewingStage: null,
  selectedStageForBriefing: null,
  selectedStageForRegister: null,
  isRegisterLoading: false,
  registerStep: 1,
  registerError: null,
  showLeaderboardSheet: false,
  isLeaderboardLoading: false,
  leaderboard: null,
  snackbarMessage: null,
  showGuide: false,
  guideStepIndex: 0,
};

export function useHomeController(deps: UseHomeControllerDeps) {
  const [state, setState] = useState<HomeControllerState>(INITIAL_STATE);
  const inFlightRef = useRef(false);
  const isMountedRef = useRef(true);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const currentStage = useMemo(
    () => deriveCurrentStage(state.stagesBuffer, state.viewingStage),
    [state.stagesBuffer, state.viewingStage],
  );
  const currentStageRef = useRef(currentStage);
  currentStageRef.current = currentStage;

  const isViewingPastStage = state.viewingStage !== null;
  const isAllStagesCompleted = useMemo(
    () =>
      deriveAllStagesCompleted(
        state.isLoading,
        state.totalStages,
        state.completedStagesCount,
        state.hasMoreUpcoming,
        currentStage,
        state.viewingStage,
      ),
    [
      state.isLoading,
      state.totalStages,
      state.completedStagesCount,
      state.hasMoreUpcoming,
      currentStage,
      state.viewingStage,
    ],
  );

  const uiState: HomeUiState = useMemo(
    () => ({
      ...state,
      currentStage,
      isViewingPastStage,
      isAllStagesCompleted,
    }),
    [state, currentStage, isViewingPastStage, isAllStagesCompleted],
  );

  const enrichAuthenticatedHud = useCallback(async (tier: AccessTier) => {
    if (tier === 'GUEST') {
      setState((prev) => ({
        ...prev,
        remainingDays: 0,
        dueLeitnerCardsCount: 0,
        userAvatarUrl: null,
      }));
      return;
    }

    const { checkSubscriptionStatusUseCase, getDueCardsCountUseCase, authRepository } =
      depsRef.current;

    const cachedUser = await authRepository.getCurrentUser();
    const [subRes, leitnerRes, remoteUserRes] = await Promise.all([
      checkSubscriptionStatusUseCase.execute(),
      getDueCardsCountUseCase.execute(),
      cachedUser?.avatar
        ? Promise.resolve(null)
        : authRepository.fetchCurrentUserRemote(),
    ]);

    if (!isMountedRef.current) return;

    const resolvedAvatar =
      (cachedUser?.avatar || null) ??
      (remoteUserRes && remoteUserRes.ok ? remoteUserRes.data.avatar || null : null);

    setState((prev) => ({
      ...prev,
      remainingDays: subRes.ok ? subRes.data.remainingDays : prev.remainingDays,
      dueLeitnerCardsCount: leitnerRes.ok ? leitnerRes.data : prev.dueLeitnerCardsCount,
      userAvatarUrl: resolvedAvatar,
    }));
  }, []);

  const loadHome = useCallback(
    async (options?: { readonly forceRefresh?: boolean }) => {
      const current = stateRef.current;
      const force = options?.forceRefresh ?? false;

      if (!force && current.stagesBuffer.length > 0) {
        const hasUncompletedInBuffer = current.stagesBuffer.some(
          (stage) => (stage.userProgress?.stars ?? 0) === 0,
        );
        if (hasUncompletedInBuffer) {
          return;
        }
        if (!current.hasMoreUpcoming && current.completedStagesCount >= current.totalStages) {
          return;
        }
      }

      if (inFlightRef.current) return;
      inFlightRef.current = true;

      setState((prev) => ({
        ...prev,
        isLoading: prev.stagesBuffer.length === 0,
        errorMessage: null,
      }));

      try {
        const { getCurrentAccessTierUseCase, getHomeStagesUseCase, guideRepository } =
          depsRef.current;
        const tier = await getCurrentAccessTierUseCase.execute();
        const result = await getHomeStagesUseCase.execute(tier, 2);

        if (!isMountedRef.current) return;

        if (!result.ok) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            errorMessage: result.error.message,
          }));
          return;
        }

        const win = result.data;
        const shouldShowGuide =
          win.stages.length > 0 && !guideRepository.isGuideCompleted(GUIDE_KEY);

        setState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage: null,
          stagesBuffer: win.stages,
          totalStages: win.totalStages,
          completedStagesCount: win.completedStagesCount,
          totalStarsEarned: win.totalStarsEarned,
          hasMoreUpcoming: win.hasMoreUpcoming,
          currentTier: win.currentTier,
          showGuide: prev.showGuide || shouldShowGuide,
        }));

        await enrichAuthenticatedHud(win.currentTier);
      } finally {
        inFlightRef.current = false;
      }
    },
    [enrichAuthenticatedHud],
  );

  const previewPastStage = useCallback(async (stageId: string) => {
    const existing = stateRef.current.stagesBuffer.find((s) => s.id === stageId);
    if (existing) {
      setState((prev) => ({
        ...prev,
        viewingStage: existing,
      }));
      return;
    }

    const res = await depsRef.current.getStageDetailUseCase.execute(
      stageId,
      stateRef.current.currentTier,
    );
    if (!isMountedRef.current) return;
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        viewingStage: res.data,
      }));
    }
  }, []);

  useEffect(() => {
    void loadHome({ forceRefresh: true }).then(() => {
      if (isMountedRef.current && depsRef.current.initialStageId) {
        void previewPastStage(depsRef.current.initialStageId);
      }
    });
  }, [loadHome, previewPastStage]);

  useEffect(() => {
    if (!state.snackbarMessage) return;
    const timer = setTimeout(() => {
      setState((prev) => ({ ...prev, snackbarMessage: null }));
    }, 3500);
    return () => clearTimeout(timer);
  }, [state.snackbarMessage]);

  const handleStageClick = useCallback((stage: Stage) => {
    switch (stage.lockStatus) {
      case 'UNLOCKED':
        setState((prev) => ({ ...prev, selectedStageForBriefing: stage }));
        break;
      case 'LOCKED_REGISTRATION':
        setState((prev) => ({
          ...prev,
          selectedStageForRegister: stage,
          registerStep: 1,
          registerError: null,
        }));
        break;
      case 'LOCKED_SUBSCRIPTION':
        depsRef.current.onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
        break;
      case 'LOCKED_PREVIOUS_STAGE':
        setState((prev) => ({
          ...prev,
          snackbarMessage: 'برای باز شدن این مرحله، مرحله قبل را تکمیل کنید.',
        }));
        break;
    }
  }, []);

  const processIntent = useCallback(
    (intent: HomeIntent) => {
      switch (intent.type) {
        case 'REFRESH_HOME':
          void loadHome({ forceRefresh: true });
          break;
        case 'START_CURRENT_STAGE': {
          const active = currentStageRef.current;
          if (active) handleStageClick(active);
          break;
        }
        case 'STAGE_CLICKED':
          handleStageClick(intent.stage);
          break;
        case 'OPEN_STAGES_LIST':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_STAGES_LIST' });
          break;
        case 'OPEN_PROFILE':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_PROFILE' });
          break;
        case 'OPEN_SUBSCRIPTION':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
          break;
        case 'OPEN_LEITNER':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LEITNER' });
          break;
        case 'OPEN_LEADERBOARD':
          setState((prev) => ({
            ...prev,
            showLeaderboardSheet: true,
            isLeaderboardLoading: true,
          }));
          void depsRef.current.getJourneyLeaderboardUseCase.execute(1, 20).then((res) => {
            if (!isMountedRef.current) return;
            setState((prev) => ({
              ...prev,
              isLeaderboardLoading: false,
              leaderboard: res.ok ? res.data : prev.leaderboard,
              snackbarMessage: res.ok ? prev.snackbarMessage : res.error.message,
            }));
          });
          break;
        case 'DISMISS_LEADERBOARD':
          setState((prev) => ({ ...prev, showLeaderboardSheet: false }));
          break;
        case 'DISMISS_BRIEFING':
          setState((prev) => ({ ...prev, selectedStageForBriefing: null }));
          break;
        case 'START_MISSION':
          setState((prev) => ({ ...prev, selectedStageForBriefing: null }));
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_CHAT', stageId: intent.stageId });
          break;
        case 'DISMISS_REGISTER':
          setState((prev) => ({
            ...prev,
            selectedStageForRegister: null,
            registerStep: 1,
            registerError: null,
          }));
          break;
        case 'RESET_REGISTER_STEP':
          setState((prev) => ({ ...prev, registerStep: 1, registerError: null }));
          break;
        case 'SEND_REGISTER_OTP':
          setState((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.sendOtpUseCase.execute(intent.phone).then((res) => {
            if (!isMountedRef.current) return;
            setState((prev) => ({
              ...prev,
              isRegisterLoading: false,
              registerStep: res.ok ? 2 : prev.registerStep,
              registerError: res.ok ? null : res.error.message,
            }));
          });
          break;
        case 'VERIFY_REGISTER_OTP':
          setState((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.verifyOtpUseCase
            .execute(intent.phone, intent.otp)
            .then(async (verifyRes) => {
              if (!isMountedRef.current) return;
              if (!verifyRes.ok) {
                setState((prev) => ({
                  ...prev,
                  isRegisterLoading: false,
                  registerError: verifyRes.error.message,
                }));
                return;
              }
              await depsRef.current.syncGuestProgressUseCase.execute();
              if (!isMountedRef.current) return;
              setState((prev) => ({
                ...prev,
                isRegisterLoading: false,
                selectedStageForRegister: null,
                registerStep: 1,
                registerError: null,
                snackbarMessage: 'ثبت‌نام با موفقیت انجام شد و مرحله ۲ باز شد!',
              }));
              await loadHome({ forceRefresh: true });
            });
          break;
        case 'RESET_TO_ACTIVE_STAGE':
          setState((prev) => ({
            ...prev,
            viewingStage: null,
          }));
          break;
        case 'PREVIEW_PAST_STAGE':
          void previewPastStage(intent.stageId);
          break;
        case 'COMPLETE_STAGE_LOCALLY': {
          const prev = stateRef.current;
          let addedCompleted = 0;
          let addedStars = 0;
          const nowIso = new Date().toISOString();
          const nextBuffer: readonly Stage[] = prev.stagesBuffer.map((stage): Stage => {
            if (stage.id !== intent.stageId) return stage;
            const prevStars = stage.userProgress?.stars ?? 0;
            if (prevStars === 0 && intent.stars > 0) addedCompleted = 1;
            if (intent.stars > prevStars) addedStars = intent.stars - prevStars;
            return {
              ...stage,
              userProgress: {
                id: stage.userProgress?.id ?? stage.id,
                userId: stage.userProgress?.userId ?? 'local',
                stageId: stage.id,
                stars: Math.max(prevStars, intent.stars),
                bestScore: stage.userProgress?.bestScore ?? 100,
                repeatCount: (stage.userProgress?.repeatCount ?? 0) + 1,
                completedAt: nowIso,
                updatedAt: nowIso,
              },
            };
          });

          const nextCompleted = prev.completedStagesCount + addedCompleted;
          const nextStars = prev.totalStarsEarned + addedStars;
          const hasUncompletedInBuffer = nextBuffer.some(
            (stage) => (stage.userProgress?.stars ?? 0) === 0,
          );
          const shouldRefetch = !hasUncompletedInBuffer && prev.hasMoreUpcoming;

          setState((curr) => ({
            ...curr,
            stagesBuffer: nextBuffer,
            completedStagesCount: nextCompleted,
            totalStarsEarned: nextStars,
          }));

          if (shouldRefetch) {
            void loadHome({ forceRefresh: true });
          }
          break;
        }
        case 'DISMISS_SNACKBAR':
          setState((prev) => ({ ...prev, snackbarMessage: null }));
          break;
        case 'NEXT_GUIDE_STEP':
          if (stateRef.current.guideStepIndex >= 1) {
            depsRef.current.guideRepository.markGuideCompleted(GUIDE_KEY);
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
          depsRef.current.guideRepository.markGuideCompleted(GUIDE_KEY);
          setState((prev) => ({ ...prev, showGuide: false, guideStepIndex: 0 }));
          break;
      }
    },
    [handleStageClick, loadHome, previewPastStage],
  );

  return { uiState, processIntent };
}
