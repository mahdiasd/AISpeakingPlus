import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AppLoadingIndicator,
  ChevronRightIcon,
  flashcardIconSrc,
  GameAvatar,
  GameButton,
  GameChip,
  GameModal,
  GameStatPill,
  GameText,
  GemIcon,
  GlassPanel,
  HistoryIcon,
  homeDesktopBgSrc,
  LockIcon,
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

const GEM_ICON = <GemIcon style={{ width: '16px', height: '16px' }} />;

function getStageCtaConfig(stage: Stage, isReplay: boolean) {
  const stars = stage.userProgress?.stars ?? 0;
  switch (stage.lockStatus) {
    case 'UNLOCKED':
      return {
        text: isReplay || stars > 0 ? 'تکرار مرحله' : 'شروع مرحله',
        variant: 'primary' as const,
        icon: undefined,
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
        icon: GEM_ICON,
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
            width: '26px',
            height: '26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <img
            src={flashcardIconSrc}
            alt="جعبه لایتنر"
            style={{ width: '24px', height: '24px', objectFit: 'contain' }}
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

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

function HoverTiltSurface({
  children,
  tiltDeg = 9,
  hoverScale = 1,
  glareRadius = 220,
  borderRadius = '26px',
  className,
}: {
  readonly children: ReactNode;
  readonly tiltDeg?: number;
  readonly hoverScale?: number;
  readonly glareRadius?: number;
  readonly borderRadius?: string;
  readonly className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const canTiltRef = useRef(false);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      canTiltRef.current = hoverQuery.matches && !motionQuery.matches;
    };
    update();
    hoverQuery.addEventListener('change', update);
    motionQuery.addEventListener('change', update);
    return () => {
      hoverQuery.removeEventListener('change', update);
      motionQuery.removeEventListener('change', update);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerEnter = () => {
    const el = cardRef.current;
    if (!el || !canTiltRef.current) return;
    rectRef.current = el.getBoundingClientRect();
    el.style.willChange = 'transform';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !canTiltRef.current) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    if (rect.width === 0 || rect.height === 0) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const rotateY = (nx - 0.5) * tiltDeg;
      const rotateX = (0.5 - ny) * tiltDeg;
      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(${hoverScale})`;
      if (glareRef.current) {
        glareRef.current.style.opacity = '1';
        glareRef.current.style.background = `radial-gradient(${glareRadius}px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, var(--home-glass-glare), transparent 70%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rectRef.current = null;
    const el = cardRef.current;
    if (el) {
      el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
      el.style.willChange = 'auto';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ borderRadius }}
      className={`home-glass-card-tilt relative ${className ?? ''}`}
    >
      {children}
      <div
        ref={glareRef}
        style={{ borderRadius }}
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
        aria-hidden="true"
      />
    </div>
  );
}

function HomeStageGlassCard({ children }: { readonly children: ReactNode }) {
  return (
    <HoverTiltSurface tiltDeg={9} hoverScale={1} glareRadius={280} borderRadius="26px">
      <div className="home-stage-glass home-stage-card relative isolate overflow-hidden rounded-[26px]">
        <div
          className="pointer-events-none absolute inset-0 z-[-1] rounded-[26px]"
          style={{
            backdropFilter: 'blur(12px) saturate(1.5)',
            WebkitBackdropFilter: 'blur(12px) saturate(1.5)',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10">{children}</div>
      </div>
    </HoverTiltSurface>
  );
}

export function HomeScreen({ uiState, onIntent }: HomeScreenProps) {
  const { currentStage } = uiState;
  const isDesktop = useIsDesktop();
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [canExpandDescription, setCanExpandDescription] = useState(false);
  const descriptionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsDescriptionExpanded(false);
    setCanExpandDescription(false);
  }, [currentStage?.id]);

  useEffect(() => {
    if (isDescriptionExpanded) return;
    const container = descriptionRef.current;
    if (!container) return;
    const textEl = container.firstElementChild as HTMLElement | null;
    if (!textEl) return;

    const checkOverflow = () => {
      setCanExpandDescription(textEl.scrollHeight > textEl.clientHeight + 2);
    };

    checkOverflow();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(checkOverflow);
    ro.observe(textEl);
    return () => ro.disconnect();
  }, [
    currentStage?.id,
    currentStage?.briefingFa,
    currentStage?.targetObjectiveFa,
    isDesktop,
    isDescriptionExpanded,
  ]);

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
  const stageBgSrc =
    currentStage.orderIndex === 1 ? homeDesktopBgSrc : currentStage.backgroundUrl;
  const progressPercent = Math.max(
    4,
    Math.min(100, (currentStage.orderIndex / Math.max(1, totalStagesCount)) * 100),
  );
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
        {/* Top HUD: Mobile symmetrical [Profile | Sub | Stars], Desktop [Profile + Stars] ... [Leitner + Sub] */}
        <header className="home-top-hud">
          <div className="home-hud-profile">
            <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
              <button
                type="button"
                aria-label="پروفایل من"
                onClick={() => onIntent({ type: 'OPEN_PROFILE' })}
                className="home-hud-glass-btn ai-glass-surface ai-pressable ai-pressable-hover"
                style={{
                  height: '40px',
                  minWidth: '40px',
                  padding: isDesktop ? '0 14px 0 8px' : '0',
                  borderRadius: '9999px',
                  color: 'var(--game-text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: isDesktop ? '8px' : '0',
                  cursor: 'pointer',
                }}
              >
                {uiState.userAvatarUrl ? (
                  <GameAvatar name="User" imageUrl={uiState.userAvatarUrl} size={isDesktop ? 28 : 38} />
                ) : (
                  <ProfileIcon style={{ width: '20px', height: '20px' }} />
                )}
                {isDesktop ? (
                  <GameText size={13} bold maxLines={1}>
                    پروفایل
                  </GameText>
                ) : null}
              </button>
            </HoverTiltSurface>
          </div>

          <div className="home-hud-subscription">
            <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={140} borderRadius="22px">
              <RubySubscriptionButton
                text={subText}
                isSubscriber={isSubscriber}
                onClick={() => onIntent({ type: 'OPEN_SUBSCRIPTION' })}
              />
            </HoverTiltSurface>
          </div>

          <div className="home-hud-stars">
            <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
              <GameStatPill
                text={
                  isDesktop
                    ? `${toFaDigits(uiState.totalStarsEarned)} ستاره`
                    : toFaDigits(uiState.totalStarsEarned)
                }
                icon={<StarIcon style={{ width: '16px', height: '16px' }} />}
                accent="var(--game-gold)"
                containerColor="var(--home-hud-glass-bg)"
                borderColor="var(--home-hud-glass-border)"
                className="home-hud-stars-pill"
                ariaLabel="جدول رده‌بندی"
                onClick={() => onIntent({ type: 'OPEN_LEADERBOARD' })}
              />
            </HoverTiltSurface>
          </div>

          {isDesktop ? (
            <div className="home-hud-leitner">
              <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={140} borderRadius="9999px">
                <JourneyLeitnerEdgePill
                  dueCount={uiState.dueLeitnerCardsCount}
                  onClick={() => onIntent({ type: 'OPEN_LEITNER' })}
                />
              </HoverTiltSurface>
            </div>
          ) : null}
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

            <HomeStageGlassCard>
              <div className="flex flex-col gap-3">
                <div className="home-card-header">
                  <GameAvatar
                    name={currentStage.characterName}
                    imageUrl={currentStage.characterAvatarUrl}
                    size={44}
                    className="home-card-avatar"
                  />
                  <div className="home-card-meta">
                    <GameText size={17} lineHeight={23} bold maxLines={2} className="home-card-title">
                      {currentStage.titleFa}
                    </GameText>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <GameText size={12} bold color="var(--game-blue)" maxLines={1}>
                      {`مرحله ${toFaDigits(currentStage.orderIndex)} از ${toFaDigits(totalStagesCount)}`}
                    </GameText>
                    {(canExpandDescription || isDescriptionExpanded) &&
                    (currentStage.briefingFa || currentStage.targetObjectiveFa) ? (
                      <button
                        type="button"
                        onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                        aria-expanded={isDescriptionExpanded}
                        aria-label={isDescriptionExpanded ? 'بستن توضیحات' : 'مشاهده کامل توضیحات'}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--game-text-secondary)] transition-colors hover:bg-white/10"
                      >
                        <ChevronRightIcon
                          style={{
                            width: '13px',
                            height: '13px',
                            transform: isDescriptionExpanded ? 'rotate(-90deg)' : 'rotate(90deg)',
                            transition: 'transform 180ms var(--ease-out)',
                          }}
                        />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Desktop progress bar */}
                <div className="home-desktop-progress-track" aria-hidden="true">
                  <div
                    className="home-desktop-progress-fill"
                    style={{ transform: `scaleX(${progressPercent / 100})` }}
                  />
                </div>

                {currentStage.briefingFa || currentStage.targetObjectiveFa ? (
                  <div
                    ref={descriptionRef}
                    role={canExpandDescription || isDescriptionExpanded ? 'button' : undefined}
                    tabIndex={canExpandDescription || isDescriptionExpanded ? 0 : undefined}
                    onClick={
                      canExpandDescription || isDescriptionExpanded
                        ? () => setIsDescriptionExpanded((prev) => !prev)
                        : undefined
                    }
                    onKeyDown={
                      canExpandDescription || isDescriptionExpanded
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setIsDescriptionExpanded((prev) => !prev);
                            }
                          }
                        : undefined
                    }
                    className={
                      canExpandDescription || isDescriptionExpanded
                        ? 'cursor-pointer select-none'
                        : undefined
                    }
                  >
                    <GameText
                      size={13}
                      lineHeight={20}
                      color="var(--game-text-secondary)"
                      maxLines={isDescriptionExpanded ? undefined : isDesktop ? 5 : 3}
                      className="home-card-subtitle"
                    >
                      {currentStage.briefingFa || currentStage.targetObjectiveFa}
                    </GameText>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2.5">
                  <GameButton
                    text={cta.text}
                    variant={cta.variant}
                    icon={cta.icon}
                    height={48}
                    textSize={15}
                    fullWidth
                    className={`home-cta-btn home-cta-${cta.variant}`}
                    onClick={() => onIntent({ type: 'START_CURRENT_STAGE' })}
                  />
                  <GameButton
                    text={
                      uiState.completedStagesCount > 0
                        ? `همه مرحله‌ها (${toFaDigits(uiState.completedStagesCount)} تا کامل شده)`
                        : 'همه مرحله‌ها'
                    }
                    variant="glass"
                    height={42}
                    textSize={13}
                    fullWidth
                    className="home-cta-btn home-cta-secondary"
                    onClick={() => onIntent({ type: 'OPEN_STAGES_LIST' })}
                  />
                </div>
              </div>
            </HomeStageGlassCard>
          </div>
        </section>

        {/* Desktop bottom stage stepper pill */}
        {stepperStages.length > 0 ? (
          <nav className="home-desktop-stepper-wrap" aria-label="مسیر مراحل پیش‌رو">
            <div className="home-desktop-stepper ai-glass-surface">
              {stepperStages.map((stage) => {
                const isActive = stage.id === currentStage.id;
                const isLocked = stage.lockStatus !== 'UNLOCKED';
                const paddedIndex = toFaDigits(String(stage.orderIndex).padStart(2, '0'));
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => onIntent({ type: 'STAGE_CLICKED', stage })}
                    className={`home-stepper-item ai-pressable${isActive ? ' active' : ''}${isLocked ? ' locked' : ''}`}
                  >
                    <span>{`${paddedIndex} ${stage.titleFa}`}</span>
                    {isLocked ? (
                      <LockIcon style={{ width: '13px', height: '13px', opacity: 0.7 }} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </nav>
        ) : null}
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
      <GameModal
        visible={Boolean(activeGuide)}
        onDismiss={() => onIntent({ type: 'NEXT_GUIDE_STEP' })}
        ariaLabel={activeGuide?.title}
      >
        {activeGuide ? (
          <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
        ) : null}
      </GameModal>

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
