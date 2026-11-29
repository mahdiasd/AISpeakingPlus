import { useEffect, useState } from 'react';
import {
  AppLoadingIndicator,
  flashcardIconSrc,
  GameAvatar,
  GameButton,
  GameChip,
  GameStatPill,
  GameText,
  GemIcon,
  GlassPanel,
  HistoryIcon,
  PlayIcon,
  ProfileIcon,
  RoadmapIcon,
  RubySubscriptionButton,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';
import type { HomeIntent, HomeUiState } from './HomeContract.js';
import { JourneyLeaderboardSheet } from './JourneyLeaderboardSheet.js';
import { RegisterBottomSheet } from './RegisterBottomSheet.js';
import { StageBriefingDialog } from './StageBriefingDialog.js';
import './HomeScreen.css';

export interface HomeScreenProps {
  readonly uiState: HomeUiState;
  readonly onIntent: (intent: HomeIntent) => void;
}

const GUIDE_STEPS = [
  {
    key: 'journey_active_stage',
    title: 'مرحله فعلی تو',
    description:
      'این مرحله داستان و تمرین فعلیته. دکمه رو بزن تا باهم مکالمه رو شروع کنیم!',
  },
  {
    key: 'journey_stages_list',
    title: 'فهرست مرحله‌ها',
    description:
      'از اینجا می‌تونی همه مرحله‌ها رو یکجا ببینی و میزان پیشرفتت رو چک کنی.',
  },
] as const;

function getStageCtaConfig(stage: Stage, isReplay: boolean) {
  const stars = stage.userProgress?.stars ?? 0;
  switch (stage.lockStatus) {
    case 'UNLOCKED':
      return {
        text: isReplay || stars > 0 ? 'تکرار مرحله' : 'شروع مرحله',
        variant: 'primary' as const,
        icon: <PlayIcon style={{ width: '16px', height: '16px' }} />,
      };
    case 'LOCKED_REGISTRATION':
      return {
        text: 'ورود و باز کردن مرحله',
        variant: 'violet' as const,
        icon: undefined,
      };
    case 'LOCKED_SUBSCRIPTION':
      return {
        text: 'باز کردن با اشتراک',
        variant: 'ruby' as const,
        icon: <GemIcon style={{ width: '16px', height: '16px' }} />,
      };
    case 'LOCKED_PREVIOUS_STAGE':
      return {
        text: 'اول مرحله قبل رو تموم کن',
        variant: 'glass' as const,
        icon: undefined,
      };
  }
}

function JourneyLeitnerEdgePill({
  dueCount,
  onClick,
}: {
  readonly dueCount: number;
  readonly onClick: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExpanded(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="home-leitner-pill-anchor">
      <button
        type="button"
        onClick={onClick}
        aria-label="جعبه لایتنر"
        className="home-leitner-pill ai-glass-surface"
      >
        <div
          dir="rtl"
          className={`home-leitner-label-wrap${isExpanded ? ' expanded' : ''}`}
        >
          <div className="home-leitner-label-inner">
            <GameText
              size={12}
              bold
              color={dueCount > 0 ? '#06B6D4' : 'var(--game-text-primary)'}
              maxLines={1}
            >
              جعبه لایتنر
            </GameText>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            width: '28px',
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <img
            src={flashcardIconSrc}
            alt="جعبه لایتنر"
            style={{ width: '26px', height: '26px', objectFit: 'contain' }}
          />
          {dueCount > 0 ? (
            <span
              style={{
                position: 'absolute',
                top: '-3px',
                left: '-3px',
                minWidth: '16px',
                height: '16px',
                padding: '0 3px',
                borderRadius: '9999px',
                background: '#06B6D4',
                color: '#FFFFFF',
                fontSize: '9px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
              }}
            >
              {toFaDigits(dueCount)}
            </span>
          ) : null}
        </div>
      </button>
    </div>
  );
}

export function HomeScreen({ uiState, onIntent }: HomeScreenProps) {
  const { currentStage } = uiState;

  if (uiState.isLoading && currentStage === null) {
    return (
      <main
        dir="rtl"
        className="home-root"
        style={{ alignItems: 'center', justifyContent: 'center', padding: '32px' }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <AppLoadingIndicator size={42} color="var(--game-gold)" />
          <GameText size={15} lineHeight={24} color="var(--game-text-secondary)" align="center">
            در حال آماده‌سازی ماجراجویی تو…
          </GameText>
        </div>
      </main>
    );
  }

  if (currentStage === null) {
    return (
      <main
        dir="rtl"
        className="home-root"
        style={{ alignItems: 'center', justifyContent: 'center', padding: '32px' }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            maxWidth: '340px',
          }}
        >
          <GameText size={15} lineHeight={24} color="var(--game-text-secondary)" align="center">
            {uiState.errorMessage ??
              'نتونستیم مرحله‌ها رو بارگذاری کنیم. اینترنتت رو چک کن و دوباره امتحان کن.'}
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH_HOME' })}
            style={{ minWidth: '200px' }}
          />
        </div>
      </main>
    );
  }

  const isSubscriber = uiState.currentTier === 'SUBSCRIBER';
  const subText = isSubscriber
    ? uiState.remainingDays > 0
      ? `${toFaDigits(uiState.remainingDays)} روز اشتراک`
      : 'اشتراک فعال'
    : 'پلاس شو ✨';

  const cta = getStageCtaConfig(currentStage, uiState.isViewingPastStage);
  const totalStagesCount = uiState.totalStages > 0 ? uiState.totalStages : uiState.stagesBuffer.length;
  const activeGuide = uiState.showGuide ? GUIDE_STEPS[uiState.guideStepIndex] : undefined;

  return (
    <main dir="rtl" className="home-root">
      {/* Mobile full-bleed single portrait artwork */}
      <div className="home-mobile-stage-bg">
        <img
          src={currentStage.backgroundUrl}
          alt={currentStage.titleFa}
          className="home-mobile-stage-img"
        />
        <div className="home-mobile-scrim-top" />
        <div className="home-mobile-scrim-bottom" />
      </div>

      {/* Desktop / Tablet ambient blurred backdrop from the same single backgroundUrl */}
      <div className="home-ambient-layer" aria-hidden="true">
        <img src={currentStage.backgroundUrl} alt="" className="home-ambient-img" />
        <div className="home-ambient-scrim" />
      </div>

      <div className="home-shell">
        {/* Symmetrical Top HUD */}
        <header className="home-top-hud">
          {uiState.userAvatarUrl ? (
            <button
              type="button"
              aria-label="پروفایل من"
              onClick={() => onIntent({ type: 'OPEN_PROFILE' })}
              className="ai-pressable ai-pressable-hover"
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                borderRadius: '9999px',
              }}
            >
              <GameAvatar name="User" imageUrl={uiState.userAvatarUrl} size={40} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="پروفایل من"
              onClick={() => onIntent({ type: 'OPEN_PROFILE' })}
              className="ai-glass-surface ai-pressable ai-pressable-hover"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '9999px',
                background: 'var(--game-panel)',
                border: '1px solid var(--game-stroke)',
                color: 'var(--game-text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <ProfileIcon style={{ width: '20px', height: '20px' }} />
            </button>
          )}

          <RubySubscriptionButton
            text={subText}
            isSubscriber={isSubscriber}
            onClick={() => onIntent({ type: 'OPEN_SUBSCRIPTION' })}
          />

          <GameStatPill
            text={toFaDigits(uiState.totalStarsEarned)}
            icon={<StarIcon style={{ width: '16px', height: '16px' }} />}
            accent="var(--game-gold)"
            ariaLabel="جدول رده‌بندی"
            onClick={() => onIntent({ type: 'OPEN_LEADERBOARD' })}
          />
        </header>

        {/* Past-stage preview chip */}
        {uiState.isViewingPastStage ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '0 14px' }}>
            <GameChip
              text="داری مرحله‌های قبلی رو مرور می‌کنی · برگشت به مرحله فعلی"
              icon={<HistoryIcon style={{ width: '14px', height: '14px' }} />}
              accent="sky"
              onClick={() => onIntent({ type: 'RESET_TO_ACTIVE_STAGE' })}
            />
          </div>
        ) : null}

        {/* Responsive main showcase */}
        <section className="home-main-grid">
          {/* Desktop / Tablet framed portrait artwork (un-cropped character focus) */}
          <div className="home-desktop-portrait-frame">
            <img
              src={currentStage.backgroundUrl}
              alt={currentStage.titleFa}
              className="home-desktop-portrait-img"
            />
            <div className="home-desktop-portrait-scrim" />
          </div>

          <div className="home-action-column">
            <JourneyLeitnerEdgePill
              dueCount={uiState.dueLeitnerCardsCount}
              onClick={() => onIntent({ type: 'OPEN_LEITNER' })}
            />

            {uiState.isAllStagesCompleted ? (
              <GlassPanel
                borderRadius={20}
                borderColor="var(--game-gold)"
                style={{ padding: '12px 14px' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <GameText size={14} bold color="var(--game-gold)">
                    آفرین! تمام مراحل فعلی رو کامل کردی 🎉
                  </GameText>
                  <GameText size={12} lineHeight={19} color="var(--game-text-secondary)">
                    می‌تونی مراحل قبلی رو مرور و تکرار کنی یا منتظر مراحل جدید باشی.
                  </GameText>
                </div>
              </GlassPanel>
            ) : null}

            <GlassPanel borderRadius={24} style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <GameAvatar
                    name={currentStage.characterName}
                    imageUrl={currentStage.characterAvatarUrl}
                    size={42}
                  />
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <GameText size={11} bold color="var(--game-blue)" maxLines={1}>
                        {`مرحله ${toFaDigits(currentStage.orderIndex)} از ${toFaDigits(totalStagesCount)}`}
                      </GameText>
                      <GameText size={11} color="var(--game-text-muted)">
                        ·
                      </GameText>
                      <GameText
                        size={11}
                        latin
                        color="var(--game-text-secondary)"
                        maxLines={1}
                      >
                        {currentStage.characterName}
                      </GameText>
                    </div>
                    <GameText size={17} lineHeight={23} bold maxLines={2}>
                      {currentStage.titleFa}
                    </GameText>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <GameButton
                    text={cta.text}
                    variant={cta.variant}
                    icon={cta.icon}
                    height={48}
                    textSize={15}
                    fullWidth
                    onClick={() => onIntent({ type: 'START_CURRENT_STAGE' })}
                  />
                  <GameButton
                    text={
                      uiState.completedStagesCount > 0
                        ? `همه مرحله‌ها (${toFaDigits(uiState.completedStagesCount)} تا کامل شده)`
                        : 'همه مرحله‌ها و پیشرفت'
                    }
                    variant="glass"
                    height={40}
                    textSize={13}
                    fullWidth
                    onClick={() => onIntent({ type: 'OPEN_STAGES_LIST' })}
                  />
                </div>
              </div>
            </GlassPanel>
          </div>
        </section>
      </div>

      {/* Snackbar Toast */}
      {uiState.snackbarMessage ? (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: 'calc(70px + env(safe-area-inset-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 900,
            maxWidth: 'calc(100vw - 32px)',
          }}
        >
          <GlassPanel
            variant="solid"
            borderRadius={18}
            borderColor="var(--game-sky)"
            style={{ padding: '12px 16px' }}
          >
            <GameText size={13} lineHeight={20}>
              {uiState.snackbarMessage}
            </GameText>
          </GlassPanel>
        </div>
      ) : null}

      {/* First-time 2-step journey_map guide */}
      {activeGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGuide.title}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 950,
            background: 'rgba(7, 8, 10, 0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => onIntent({ type: 'NEXT_GUIDE_STEP' })}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '340px' }}>
            <GlassPanel
              variant="solid"
              borderRadius={22}
              borderColor="var(--game-blue)"
              style={{ padding: '18px' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '10px',
                      background: 'var(--game-support-badge-bg)',
                      color: 'var(--game-blue)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {uiState.guideStepIndex === 0 ? (
                      <PlayIcon style={{ width: '16px', height: '16px' }} />
                    ) : (
                      <RoadmapIcon style={{ width: '16px', height: '16px' }} />
                    )}
                  </div>
                  <GameText size={15} bold>
                    {activeGuide.title}
                  </GameText>
                </div>
                <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
                  {activeGuide.description}
                </GameText>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <GameButton
                    text="رد کردن"
                    variant="glass"
                    height={38}
                    textSize={12}
                    onClick={() => onIntent({ type: 'MARK_GUIDE_COMPLETED' })}
                  />
                  <GameButton
                    text={uiState.guideStepIndex === 0 ? 'بعدی' : 'متوجه شدم'}
                    variant="primary"
                    height={38}
                    textSize={12}
                    onClick={() => onIntent({ type: 'NEXT_GUIDE_STEP' })}
                  />
                </div>
              </div>
            </GlassPanel>
          </div>
        </div>
      ) : null}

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
