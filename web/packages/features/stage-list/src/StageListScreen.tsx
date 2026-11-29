import { useEffect, useRef } from 'react';
import {
  AppBackButton,
  AppLoadingIndicator,
  GameButton,
  GameStatPill,
  GameText,
  GlassPanel,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';
import {
  groupStagesByPhase,
  resolveActiveStage,
  resolveBackdropStage,
  type StageListIntent,
  type StageListUiState,
} from './StageListContract.js';
import { PhaseHeaderCard } from './PhaseHeaderCard.js';
import { StageListItemCard } from './StageListItemCard.js';
import { StagesHeaderStatsCard } from './StagesHeaderStatsCard.js';
import './StageListScreen.css';

export interface StageListScreenProps {
  readonly uiState: StageListUiState;
  readonly onIntent: (intent: StageListIntent) => void;
}

export function StageListScreen({ uiState, onIntent }: StageListScreenProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const hasAutoScrolledRef = useRef(false);
  const onIntentRef = useRef(onIntent);
  onIntentRef.current = onIntent;

  const activeStage = resolveActiveStage(
    uiState.stages,
    uiState.activeStageOrderIndex,
    uiState.hasMore,
  );
  const backdropStage = resolveBackdropStage(uiState.stages, activeStage);
  const phaseGroups = groupStagesByPhase(uiState.stages);

  // Auto-scroll smoothly to the active current stage once after initial load completes
  useEffect(() => {
    if (uiState.isLoading || uiState.stages.length === 0 || hasAutoScrolledRef.current) {
      return;
    }
    const target = document.querySelector<HTMLElement>('[data-active-stage="true"]');
    if (target && typeof target.scrollIntoView === 'function') {
      hasAutoScrolledRef.current = true;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    } else if (activeStage === null) {
      // Wait for next page if active stage hasn't loaded yet, unless no more pages exist
      if (!uiState.hasMore) {
        hasAutoScrolledRef.current = true;
      }
    } else {
      hasAutoScrolledRef.current = true;
    }
  }, [activeStage, uiState.hasMore, uiState.isLoading, uiState.stages.length]);

  // Automatic infinite-scroll pagination via IntersectionObserver sentinel
  useEffect(() => {
    if (!uiState.hasMore || uiState.isLoading || uiState.isLoadingMore || uiState.loadMoreError !== null) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onIntentRef.current({ type: 'LOAD_MORE' });
        }
      },
      { rootMargin: '240px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [uiState.hasMore, uiState.isLoading, uiState.isLoadingMore, uiState.loadMoreError, uiState.stages.length]);

  const totalStages =
    uiState.totalStages > 0 ? uiState.totalStages : uiState.stages.length;
  const maxPossibleStars = totalStages * 3;
  const progressPercentage =
    totalStages > 0 ? uiState.completedStagesCount / totalStages : 0;
  const seasonTitle =
    uiState.stages[0]?.seasonTitleFa || 'فصل اول: روزهای آغازین در لندن';

  return (
    <main dir="rtl" className="stage-list-root">
      {/* Ambient frosted backdrop reusing existing currentStage.backgroundUrl */}
      <div className="stage-list-backdrop" aria-hidden="true">
        {backdropStage?.backgroundUrl ? (
          <img
            src={backdropStage.backgroundUrl}
            alt=""
            className="stage-list-backdrop-img"
          />
        ) : (
          <div className="stage-list-backdrop-fallback" />
        )}
        <div className="stage-list-backdrop-scrim" />
      </div>

      {/* Symmetrical RTL Translucent Top Bar */}
      <header className="stage-list-topbar">
        <div className="stage-list-topbar-inner">
          <div className="stage-list-topbar-start">
            <AppBackButton onClick={() => onIntent({ type: 'BACK_CLICKED' })} />
          </div>

          <div className="stage-list-topbar-title">
            <GameText size={18} lineHeight={24} bold align="center">
              همه مراحل
            </GameText>
          </div>

          <div className="stage-list-topbar-end">
            {uiState.stages.length > 0 ? (
              <GameStatPill
                text={toFaDigits(uiState.totalStarsEarned)}
                icon={<StarIcon style={{ width: '16px', height: '16px' }} />}
                accent="var(--game-gold)"
                ariaLabel={`مجموع ستاره‌ها: ${toFaDigits(uiState.totalStarsEarned)}`}
              />
            ) : (
              <div style={{ width: '38px', height: '38px' }} aria-hidden="true" />
            )}
          </div>
        </div>
      </header>

      {/* Body States */}
      {uiState.isLoading && uiState.stages.length === 0 ? (
        <div className="stage-list-center-state">
          <AppLoadingIndicator size={42} color="var(--game-blue)" />
          <GameText size={14} color="var(--game-text-secondary)" align="center">
            در حال بارگذاری مرحله‌های ماجراجویی…
          </GameText>
        </div>
      ) : uiState.stages.length === 0 && uiState.errorMessage !== null ? (
        <div className="stage-list-center-state">
          <GameText
            size={14}
            lineHeight={22}
            color="var(--game-text-secondary)"
            align="center"
          >
            {uiState.errorMessage}
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH' })}
            style={{ width: '200px' }}
          />
        </div>
      ) : uiState.stages.length === 0 ? (
        <div className="stage-list-center-state">
          <GameText
            size={14}
            lineHeight={22}
            color="var(--game-text-secondary)"
            align="center"
          >
            هنوز مرحله‌ای ثبت نشده است.
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH' })}
            style={{ width: '200px' }}
          />
        </div>
      ) : (
        <div className="stage-list-body">
          <StagesHeaderStatsCard
            totalStars={uiState.totalStarsEarned}
            maxStars={maxPossibleStars}
            completedStages={uiState.completedStagesCount}
            totalStages={totalStages}
            progressPercentage={progressPercentage}
            seasonTitle={seasonTitle}
          />

          {phaseGroups.map((group, groupIndex) => (
            <section
              key={group.phaseNumber}
              aria-label={`فاز ${toFaDigits(group.phaseNumber)}: ${group.phaseTitleFa}`}
            >
              <PhaseHeaderCard
                phaseNumber={group.phaseNumber}
                phaseTitleFa={group.phaseTitleFa}
                completedStages={group.completedStages}
                totalStages={group.stages.length}
                isFirstPhase={groupIndex === 0}
              />

              {group.stages.map((stage, idxInPhase) => (
                <StageListItemCard
                  key={stage.id}
                  stage={stage}
                  isActiveCurrentStage={activeStage?.id === stage.id}
                  isFirst={idxInPhase === 0}
                  isLast={idxInPhase === group.stages.length - 1}
                  onStageClick={(clicked) =>
                    onIntent({ type: 'STAGE_CLICKED', stage: clicked })
                  }
                />
              ))}
            </section>
          ))}

          {/* Bottom Infinite-Scroll Sentinel + Loading / Retry Footer */}
          <div
            ref={sentinelRef}
            data-testid="stage-list-sentinel"
            className="stage-list-sentinel"
          >
            {uiState.isLoadingMore ? (
              <GlassPanel borderRadius={9999} className="stage-list-loadmore-pill">
                <AppLoadingIndicator size={18} color="var(--game-blue)" />
                <GameText size={12} color="var(--game-text-secondary)">
                  در حال بارگذاری مرحله‌های بیشتر…
                </GameText>
              </GlassPanel>
            ) : uiState.loadMoreError ? (
              <GlassPanel
                variant="solid"
                borderRadius={18}
                borderColor="var(--game-coral)"
                style={{ padding: '10px 14px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                  }}
                >
                  <GameText size={12} color="var(--game-text-secondary)">
                    {uiState.loadMoreError}
                  </GameText>
                  <GameButton
                    text="تلاش دوباره"
                    variant="glass"
                    height={36}
                    textSize={12}
                    onClick={() => onIntent({ type: 'RETRY_LOAD_MORE' })}
                  />
                </div>
              </GlassPanel>
            ) : null}
          </div>
        </div>
      )}

      {/* Floating Bottom Toast */}
      {uiState.toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="stage-list-toast"
          onClick={() => onIntent({ type: 'DISMISS_TOAST' })}
        >
          <GlassPanel
            variant="solid"
            borderRadius={20}
            borderColor="color-mix(in srgb, var(--game-coral) 60%, transparent)"
            style={{ padding: '12px 16px' }}
          >
            <GameText size={13} lineHeight={20}>
              {uiState.toastMessage}
            </GameText>
          </GlassPanel>
        </div>
      ) : null}
    </main>
  );
}
