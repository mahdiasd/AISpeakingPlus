import {
  AppSnackbar,
  GameChip,
  GameText,
  GlassPanel,
  HistoryIcon,
  homeDesktopBgSrc,
  ScreenErrorState,
  ScreenLoadingState,
  toFaDigits,
  useIsDesktop,
} from '@aispeaking/ui';
import type { HomeIntent, HomeUiState } from './HomeContract.js';
import { HomeDesktopStepper } from './components/HomeDesktopStepper.js';
import { HomeGuideModal } from './components/HomeGuideModal.js';
import { HomeStageCard } from './components/HomeStageCard.js';
import { HomeTopHud } from './components/HomeTopHud.js';
import { JourneyLeitnerEdgePill } from './components/JourneyLeitnerEdgePill.js';
import { JourneyLeaderboardSheet } from './JourneyLeaderboardSheet.js';
import { RegisterBottomSheet } from './RegisterBottomSheet.js';
import { StageBriefingDialog } from './StageBriefingDialog.js';
import './HomeScreen.css';

export interface HomeScreenProps {
  readonly uiState: HomeUiState;
  readonly onIntent: (intent: HomeIntent) => void;
}

export function HomeScreen({ uiState, onIntent }: HomeScreenProps) {
  const { currentStage } = uiState;
  const isDesktop = useIsDesktop();

  if (uiState.isLoading && currentStage === null) {
    return (
      <ScreenLoadingState
        message="در حال آماده‌سازی ماجراجویی تو…"
        className="home-root"
      />
    );
  }

  if (currentStage === null) {
    return (
      <ScreenErrorState
        message={
          uiState.errorMessage ??
          'نتونستیم مرحله‌ها رو بارگذاری کنیم. اینترنتت رو چک کن و دوباره امتحان کن.'
        }
        onRetry={() => onIntent({ type: 'REFRESH_HOME' })}
        className="home-root"
      />
    );
  }

  const isSubscriber = uiState.currentTier === 'SUBSCRIBER';
  const subText = isSubscriber
    ? uiState.remainingDays > 0
      ? `${toFaDigits(uiState.remainingDays)} روز اشتراک`
      : 'اشتراک فعال'
    : 'پلاس شو ✨';

  const totalStagesCount =
    uiState.totalStages > 0 ? uiState.totalStages : uiState.stagesBuffer.length;
  const stageBgSrc =
    currentStage.orderIndex === 1 ? homeDesktopBgSrc : currentStage.backgroundUrl;
  const stepperStages = uiState.stagesBuffer.slice(0, 3);

  return (
    <main dir="rtl" className="home-root">
      {/* Shared responsive stage background (crops from right on mobile to frame left-side character) */}
      <div className="home-stage-bg" aria-hidden="true">
        <img src={stageBgSrc} alt="" className="home-stage-img" />
        <div className="home-scrim-top" />
        <div className="home-scrim-bottom" />
        <div className="home-desktop-scrim-card" />
      </div>

      <div className="home-shell">
        <HomeTopHud
          isDesktop={isDesktop}
          isSubscriber={isSubscriber}
          subText={subText}
          userAvatarUrl={uiState.userAvatarUrl}
          totalStarsEarned={uiState.totalStarsEarned}
          dueLeitnerCardsCount={uiState.dueLeitnerCardsCount}
          onIntent={onIntent}
        />

        {uiState.isViewingPastStage ? (
          <div className="flex justify-center px-3.5">
            <GameChip
              text="داری مرحله‌های قبلی رو مرور می‌کنی · برگشت به مرحله فعلی"
              icon={<HistoryIcon style={{ width: '14px', height: '14px' }} />}
              accent="sky"
              onClick={() => onIntent({ type: 'RESET_TO_ACTIVE_STAGE' })}
            />
          </div>
        ) : null}

        <section className="home-main-grid">
          {!isDesktop ? (
            <div className="home-mobile-leitner-slot">
              <JourneyLeitnerEdgePill
                dueCount={uiState.dueLeitnerCardsCount}
                onClick={() => onIntent({ type: 'OPEN_LEITNER' })}
              />
            </div>
          ) : null}

          <div className="home-action-column">
            {uiState.isAllStagesCompleted ? (
              <GlassPanel
                borderRadius={20}
                borderColor="var(--game-gold)"
                style={{ padding: '12px 14px' }}
              >
                <div className="flex flex-col gap-1">
                  <GameText size={14} bold color="var(--game-gold)">
                    آفرین! تمام مراحل فعلی رو کامل کردی 🎉
                  </GameText>
                  <GameText size={12} lineHeight={19} color="var(--game-text-secondary)">
                    می‌تونی مراحل قبلی رو مرور و تکرار کنی یا منتظر مراحل جدید باشی.
                  </GameText>
                </div>
              </GlassPanel>
            ) : null}

            <HomeStageCard
              currentStage={currentStage}
              totalStagesCount={totalStagesCount}
              completedStagesCount={uiState.completedStagesCount}
              isViewingPastStage={uiState.isViewingPastStage}
              isDesktop={isDesktop}
              onIntent={onIntent}
            />
          </div>
        </section>

        <HomeDesktopStepper
          stages={stepperStages}
          currentStageId={currentStage.id}
          onStageClick={(stage) => onIntent({ type: 'STAGE_CLICKED', stage })}
        />
      </div>

      <AppSnackbar message={uiState.snackbarMessage} />

      <HomeGuideModal
        visible={uiState.showGuide}
        stepIndex={uiState.guideStepIndex}
        onNext={() => onIntent({ type: 'NEXT_GUIDE_STEP' })}
        onPrevious={() => onIntent({ type: 'PREV_GUIDE_STEP' })}
        onSkip={() => onIntent({ type: 'MARK_GUIDE_COMPLETED' })}
      />

      <StageBriefingDialog
        visible={uiState.selectedStageForBriefing !== null}
        stage={uiState.selectedStageForBriefing}
        onDismiss={() => onIntent({ type: 'DISMISS_BRIEFING' })}
        onStartMission={(stage) => onIntent({ type: 'START_MISSION', stageId: stage.id })}
      />

      <RegisterBottomSheet
        visible={uiState.selectedStageForRegister !== null}
        stage={uiState.selectedStageForRegister}
        step={uiState.registerStep}
        isLoading={uiState.isRegisterLoading}
        errorMessage={uiState.registerError}
        onDismiss={() => onIntent({ type: 'DISMISS_REGISTER' })}
        onSendOtp={(phone) => onIntent({ type: 'SEND_REGISTER_OTP', phone })}
        onVerifyOtp={(phone, otp) => onIntent({ type: 'VERIFY_REGISTER_OTP', phone, otp })}
        onEditPhone={() => onIntent({ type: 'RESET_REGISTER_STEP' })}
      />

      <JourneyLeaderboardSheet
        visible={uiState.showLeaderboardSheet}
        isLoading={uiState.isLeaderboardLoading}
        leaderboard={uiState.leaderboard}
        onDismiss={() => onIntent({ type: 'DISMISS_LEADERBOARD' })}
      />
    </main>
  );
}
