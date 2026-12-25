import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@aispeaking/domain';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { HomeStagesWindow, Stage } from '@aispeaking/domain/models/stage';
import type { SendOtpUseCase, VerifyOtpUseCase } from '@aispeaking/domain/usecases/authUseCases';
import type { GetDueCardsCountUseCase } from '@aispeaking/domain/usecases/leitnerUseCases';
import type { GetCurrentAccessTierUseCase } from '@aispeaking/domain';
import type {
  GetHomeStagesUseCase,
  GetStageDetailUseCase,
  SyncGuestProgressUseCase,
} from '@aispeaking/domain/usecases/stageUseCases';
import type { CheckSubscriptionStatusUseCase } from '@aispeaking/domain/usecases/subscriptionUseCases';
import type { HomeEffect, HomeIntent, HomeUiState } from './HomeContract.js';
import { HOME_GUIDE_STEPS } from './components/HomeGuideModal.js';

const GUIDE_KEY = 'journey_map';
const DEFAULT_LOAD_ERROR = 'خطا در برقراری ارتباط با سرور';

export interface UseHomeControllerDeps {
  readonly getHomeStagesUseCase: GetHomeStagesUseCase;
  readonly getStageDetailUseCase: GetStageDetailUseCase;
  readonly getCurrentAccessTierUseCase: GetCurrentAccessTierUseCase;
  readonly checkSubscriptionStatusUseCase: CheckSubscriptionStatusUseCase;
  readonly getDueCardsCountUseCase: GetDueCardsCountUseCase;
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly authRepository: AuthRepository;
  readonly guideRepository: GuideRepository;
  readonly initialStageId?: string | null;
  readonly onEffect: (effect: HomeEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

interface HomeHudData {
  readonly remainingDays: number;
  readonly dueLeitnerCardsCount: number;
  readonly userAvatarUrl: string | null;
}

interface HomeLocalUiState {
  readonly viewingStage: Stage | null;
  readonly selectedStageForBriefing: Stage | null;
  readonly selectedStageForRegister: Stage | null;
  readonly isRegisterLoading: boolean;
  readonly registerStep: 1 | 2;
  readonly registerError: string | null;
  readonly snackbarMessage: string | null;
  readonly showGuide: boolean;
  readonly guideStepIndex: number;
}

const INITIAL_LOCAL_STATE: HomeLocalUiState = {
  viewingStage: null,
  selectedStageForBriefing: null,
  selectedStageForRegister: null,
  isRegisterLoading: false,
  registerStep: 1,
  registerError: null,
  snackbarMessage: null,
  showGuide: false,
  guideStepIndex: 0,
};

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

export function useHomeController(deps: UseHomeControllerDeps) {
  const queryClient = useQueryClient();
  const [local, setLocal] = useState<HomeLocalUiState>(INITIAL_LOCAL_STATE);
  const isMountedRef = useRef(true);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const localRef = useRef(local);
  localRef.current = local;
  const handledInitialStageIdRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const homeQuery = useQuery<HomeStagesWindow>({
    queryKey: queryKeys.home.stages,
    queryFn: async () => {
      const { getCurrentAccessTierUseCase, getHomeStagesUseCase } = depsRef.current;
      const tier = await getCurrentAccessTierUseCase.execute();
      const result = await getHomeStagesUseCase.execute(tier, 2);
      if (!result.ok) {
        throw new Error(result.error.message || DEFAULT_LOAD_ERROR);
      }
      return result.data;
    },
  });

  const homeData = homeQuery.data;
  const currentTier = homeData?.currentTier ?? 'GUEST';

  const hudQuery = useQuery<HomeHudData>({
    queryKey: queryKeys.home.hud,
    enabled: homeData != null && homeData.currentTier !== 'GUEST',
    queryFn: async () => {
      const tier = homeData?.currentTier ?? 'GUEST';
      if (tier === 'GUEST') {
        return { remainingDays: 0, dueLeitnerCardsCount: 0, userAvatarUrl: null };
      }

      try {
        const { checkSubscriptionStatusUseCase, getDueCardsCountUseCase, authRepository } =
          depsRef.current;

        const cachedUser = await authRepository.getCurrentUser();
        const [subRes, leitnerRes, remoteUserRes] = await Promise.all([
          // REGISTERED_FREE already implies remainingDays === 0 from GetCurrentAccessTierUseCase.
          tier === 'SUBSCRIBER' ? checkSubscriptionStatusUseCase.execute() : Promise.resolve(null),
          getDueCardsCountUseCase.execute(),
          cachedUser?.avatar
            ? Promise.resolve(null)
            : authRepository.fetchCurrentUserRemote(),
        ]);

        const resolvedAvatar =
          (cachedUser?.avatar || null) ??
          (remoteUserRes && remoteUserRes.ok ? remoteUserRes.data.avatar || null : null);

        return {
          remainingDays:
            tier === 'SUBSCRIBER' ? (subRes && subRes.ok ? subRes.data.remainingDays : 0) : 0,
          dueLeitnerCardsCount: leitnerRes.ok ? leitnerRes.data : 0,
          userAvatarUrl: resolvedAvatar,
        };
      } catch {
        // HUD enrichment is best-effort; keep stages usable even if secondary HUD requests fail.
        return { remainingDays: 0, dueLeitnerCardsCount: 0, userAvatarUrl: null };
      }
    },
  });

  const stagesBuffer = useMemo(() => homeData?.stages ?? [], [homeData?.stages]);
  const totalStages = homeData?.totalStages ?? 0;
  const completedStagesCount = homeData?.completedStagesCount ?? 0;
  const totalStarsEarned = homeData?.totalStarsEarned ?? 0;
  const hasMoreUpcoming = homeData?.hasMoreUpcoming ?? false;
  const isLoading = homeQuery.isPending;
  const errorMessage =
    homeQuery.isError && !homeData
      ? homeQuery.error instanceof Error && homeQuery.error.message
        ? homeQuery.error.message
        : DEFAULT_LOAD_ERROR
      : null;

  const currentStage = useMemo(
    () => deriveCurrentStage(stagesBuffer, local.viewingStage),
    [stagesBuffer, local.viewingStage],
  );
  const currentStageRef = useRef(currentStage);
  currentStageRef.current = currentStage;

  const isViewingPastStage = local.viewingStage !== null;
  const isAllStagesCompleted = useMemo(
    () =>
      deriveAllStagesCompleted(
        isLoading,
        totalStages,
        completedStagesCount,
        hasMoreUpcoming,
        currentStage,
        local.viewingStage,
      ),
    [isLoading, totalStages, completedStagesCount, hasMoreUpcoming, currentStage, local.viewingStage],
  );

  const remainingDays =
    currentTier === 'SUBSCRIBER' ? (hudQuery.data?.remainingDays ?? 0) : 0;
  const dueLeitnerCardsCount =
    currentTier !== 'GUEST' ? (hudQuery.data?.dueLeitnerCardsCount ?? 0) : 0;
  const userAvatarUrl =
    currentTier !== 'GUEST' ? (hudQuery.data?.userAvatarUrl ?? null) : null;

  const uiState: HomeUiState = useMemo(
    () => ({
      isLoading,
      errorMessage,
      stagesBuffer,
      totalStages,
      completedStagesCount,
      totalStarsEarned,
      hasMoreUpcoming,
      currentTier,
      remainingDays,
      userAvatarUrl,
      dueLeitnerCardsCount,
      viewingStage: local.viewingStage,
      selectedStageForBriefing: local.selectedStageForBriefing,
      selectedStageForRegister: local.selectedStageForRegister,
      isRegisterLoading: local.isRegisterLoading,
      registerStep: local.registerStep,
      registerError: local.registerError,
      snackbarMessage: local.snackbarMessage,
      showGuide: local.showGuide,
      guideStepIndex: local.guideStepIndex,
      currentStage,
      isViewingPastStage,
      isAllStagesCompleted,
    }),
    [
      isLoading,
      errorMessage,
      stagesBuffer,
      totalStages,
      completedStagesCount,
      totalStarsEarned,
      hasMoreUpcoming,
      currentTier,
      remainingDays,
      userAvatarUrl,
      dueLeitnerCardsCount,
      local,
      currentStage,
      isViewingPastStage,
      isAllStagesCompleted,
    ],
  );

  useEffect(() => {
    if (!homeData || homeData.stages.length === 0) return;
    if (!depsRef.current.guideRepository.isGuideCompleted(GUIDE_KEY)) {
      setLocal((prev) => (prev.showGuide ? prev : { ...prev, showGuide: true }));
    }
  }, [homeData]);

  const previewPastStage = useCallback(
    async (stageId: string) => {
      const cached = queryClient.getQueryData<HomeStagesWindow>(queryKeys.home.stages);
      const existing = cached?.stages.find((s) => s.id === stageId);
      if (existing) {
        setLocal((prev) => ({
          ...prev,
          viewingStage: existing,
        }));
        return;
      }

      const tier = cached?.currentTier ?? 'GUEST';
      const res = await depsRef.current.getStageDetailUseCase.execute(stageId, tier);
      if (!isMountedRef.current) return;
      if (res.ok) {
        setLocal((prev) => ({
          ...prev,
          viewingStage: res.data,
        }));
      }
    },
    [queryClient],
  );

  const initialStageId = deps.initialStageId ?? null;
  useEffect(() => {
    if (!homeData || !initialStageId) return;
    if (handledInitialStageIdRef.current === initialStageId) return;
    handledInitialStageIdRef.current = initialStageId;
    void previewPastStage(initialStageId);
  }, [homeData, initialStageId, previewPastStage]);

  useEffect(() => {
    if (!local.snackbarMessage) return;
    const timer = setTimeout(() => {
      setLocal((prev) => ({ ...prev, snackbarMessage: null }));
    }, 3500);
    return () => clearTimeout(timer);
  }, [local.snackbarMessage]);

  const handleStageClick = useCallback((stage: Stage) => {
    const { onAnalyticsEvent, onEffect } = depsRef.current;
    switch (stage.lockStatus) {
      case 'UNLOCKED':
        onAnalyticsEvent?.('stage_briefing_opened', {
          stage_id: stage.id,
          stage_order: stage.orderIndex,
          lock_status: stage.lockStatus,
        });
        setLocal((prev) => ({ ...prev, selectedStageForBriefing: stage }));
        break;
      case 'LOCKED_REGISTRATION':
        onAnalyticsEvent?.('stage_locked_click', {
          stage_id: stage.id,
          stage_order: stage.orderIndex,
          lock_status: 'auth_required',
        });
        onAnalyticsEvent?.('guest_register_sheet_opened', {
          source_screen: 'home',
        });
        setLocal((prev) => ({
          ...prev,
          selectedStageForRegister: stage,
          registerStep: 1,
          registerError: null,
        }));
        break;
      case 'LOCKED_SUBSCRIPTION':
        onAnalyticsEvent?.('stage_locked_click', {
          stage_id: stage.id,
          stage_order: stage.orderIndex,
          lock_status: 'subscription_required',
        });
        onAnalyticsEvent?.('journey_subscription_cta_clicked', {
          source: 'locked_stage',
        });
        onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
        break;
      case 'LOCKED_PREVIOUS_STAGE':
        onAnalyticsEvent?.('stage_locked_click', {
          stage_id: stage.id,
          stage_order: stage.orderIndex,
          lock_status: 'prerequisite',
        });
        setLocal((prev) => ({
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
          void queryClient.invalidateQueries({ queryKey: queryKeys.home.all });
          void homeQuery.refetch();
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
          depsRef.current.onAnalyticsEvent?.('journey_subscription_cta_clicked', {
            source: 'home_header',
          });
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
          break;
        case 'OPEN_LEITNER':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LEITNER' });
          break;
        case 'OPEN_LEADERBOARD':
          depsRef.current.onAnalyticsEvent?.('leaderboard_opened', {
            source: 'home_sheet',
            is_refresh: false,
          });
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LEADERBOARD' });
          break;
        case 'DISMISS_BRIEFING':
          setLocal((prev) => ({ ...prev, selectedStageForBriefing: null }));
          break;
        case 'START_MISSION': {
          const briefingStage = localRef.current.selectedStageForBriefing;
          depsRef.current.onAnalyticsEvent?.('stage_opened', {
            stage_id: intent.stageId,
            stage_order: briefingStage?.orderIndex ?? 0,
            access_tier: currentTier,
            source: 'home',
          });
          setLocal((prev) => ({ ...prev, selectedStageForBriefing: null }));
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_CHAT', stageId: intent.stageId });
          break;
        }
        case 'DISMISS_REGISTER':
          setLocal((prev) => ({
            ...prev,
            selectedStageForRegister: null,
            registerStep: 1,
            registerError: null,
          }));
          break;
        case 'RESET_REGISTER_STEP':
          setLocal((prev) => ({ ...prev, registerStep: 1, registerError: null }));
          break;
        case 'SEND_REGISTER_OTP':
          setLocal((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.sendOtpUseCase.execute(intent.phone).then((res) => {
            if (!isMountedRef.current) return;
            setLocal((prev) => ({
              ...prev,
              isRegisterLoading: false,
              registerStep: res.ok ? 2 : prev.registerStep,
              registerError: res.ok ? null : res.error.message,
            }));
          });
          break;
        case 'VERIFY_REGISTER_OTP':
          setLocal((prev) => ({ ...prev, isRegisterLoading: true, registerError: null }));
          void depsRef.current.verifyOtpUseCase
            .execute(intent.phone, intent.otp)
            .then(async (verifyRes) => {
              if (!isMountedRef.current) return;
              if (!verifyRes.ok) {
                setLocal((prev) => ({
                  ...prev,
                  isRegisterLoading: false,
                  registerError: verifyRes.error.message,
                }));
                return;
              }
              await depsRef.current.syncGuestProgressUseCase.execute();
              if (!isMountedRef.current) return;
              setLocal((prev) => ({
                ...prev,
                isRegisterLoading: false,
                selectedStageForRegister: null,
                registerStep: 1,
                registerError: null,
                snackbarMessage: 'ثبت‌نام با موفقیت انجام شد و مرحله ۲ باز شد!',
              }));
              await queryClient.resetQueries();
            });
          break;
        case 'RESET_TO_ACTIVE_STAGE':
          setLocal((prev) => ({
            ...prev,
            viewingStage: null,
          }));
          break;
        case 'PREVIEW_PAST_STAGE':
          void previewPastStage(intent.stageId);
          break;
        case 'COMPLETE_STAGE_LOCALLY': {
          let shouldRefetch = false;
          queryClient.setQueryData<HomeStagesWindow>(queryKeys.home.stages, (prev) => {
            if (!prev) return prev;
            let addedCompleted = 0;
            let addedStars = 0;
            const nowIso = new Date().toISOString();
            const nextBuffer: readonly Stage[] = prev.stages.map((stage): Stage => {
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

            const hasUncompletedInBuffer = nextBuffer.some(
              (stage) => (stage.userProgress?.stars ?? 0) === 0,
            );
            shouldRefetch = !hasUncompletedInBuffer && prev.hasMoreUpcoming;

            return {
              ...prev,
              stages: nextBuffer,
              completedStagesCount: prev.completedStagesCount + addedCompleted,
              totalStarsEarned: prev.totalStarsEarned + addedStars,
            };
          });

          if (shouldRefetch) {
            void queryClient.invalidateQueries({ queryKey: queryKeys.home.stages });
          }
          break;
        }
        case 'DISMISS_SNACKBAR':
          setLocal((prev) => ({ ...prev, snackbarMessage: null }));
          break;
        case 'NEXT_GUIDE_STEP':
          if (localRef.current.guideStepIndex >= HOME_GUIDE_STEPS.length - 1) {
            depsRef.current.guideRepository.markGuideCompleted(GUIDE_KEY);
            setLocal((prev) => ({ ...prev, showGuide: false, guideStepIndex: 0 }));
          } else {
            setLocal((prev) => ({ ...prev, guideStepIndex: prev.guideStepIndex + 1 }));
          }
          break;
        case 'PREV_GUIDE_STEP':
          setLocal((prev) => ({
            ...prev,
            guideStepIndex: Math.max(0, prev.guideStepIndex - 1),
          }));
          break;
        case 'MARK_GUIDE_COMPLETED':
          depsRef.current.guideRepository.markGuideCompleted(GUIDE_KEY);
          setLocal((prev) => ({ ...prev, showGuide: false, guideStepIndex: 0 }));
          break;
      }
    },
    [handleStageClick, homeQuery, previewPastStage, queryClient],
  );

  return { uiState, processIntent };
}
