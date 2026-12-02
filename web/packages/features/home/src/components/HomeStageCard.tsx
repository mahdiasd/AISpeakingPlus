import { useEffect, useRef, useState } from 'react';
import {
  ChevronRightIcon,
  GameAvatar,
  GameButton,
  GameText,
  GemIcon,
  HoverTiltSurface,
  toFaDigits,
} from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';
import type { HomeIntent } from '../HomeContract.js';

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

export interface HomeStageCardProps {
  readonly currentStage: Stage;
  readonly totalStagesCount: number;
  readonly completedStagesCount: number;
  readonly isViewingPastStage: boolean;
  readonly isDesktop: boolean;
  readonly onIntent: (intent: HomeIntent) => void;
}

export function HomeStageCard({
  currentStage,
  totalStagesCount,
  completedStagesCount,
  isViewingPastStage,
  isDesktop,
  onIntent,
}: HomeStageCardProps) {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [canExpandDescription, setCanExpandDescription] = useState(false);
  const descriptionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsDescriptionExpanded(false);
    setCanExpandDescription(false);
  }, [currentStage.id]);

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
    currentStage.id,
    currentStage.briefingFa,
    currentStage.targetObjectiveFa,
    isDesktop,
    isDescriptionExpanded,
  ]);

  const cta = getStageCtaConfig(currentStage, isViewingPastStage);
  const progressPercent = Math.max(
    4,
    Math.min(100, (currentStage.orderIndex / Math.max(1, totalStagesCount)) * 100),
  );
  const hasDescription = Boolean(currentStage.briefingFa || currentStage.targetObjectiveFa);
  const isToggleable = (canExpandDescription || isDescriptionExpanded) && hasDescription;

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
        <div className="relative z-10 flex flex-col gap-3">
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
              {isToggleable ? (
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

          <div className="home-desktop-progress-track" aria-hidden="true">
            <div
              className="home-desktop-progress-fill"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>

          {hasDescription ? (
            <div
              ref={descriptionRef}
              role={isToggleable ? 'button' : undefined}
              tabIndex={isToggleable ? 0 : undefined}
              onClick={
                isToggleable ? () => setIsDescriptionExpanded((prev) => !prev) : undefined
              }
              onKeyDown={
                isToggleable
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsDescriptionExpanded((prev) => !prev);
                      }
                    }
                  : undefined
              }
              className={isToggleable ? 'cursor-pointer select-none' : undefined}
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

          <div className="flex flex-row items-center gap-2.5">
            <div data-guide-target="journey_active_stage" className="min-w-0 flex-[1.3]">
              <GameButton
                text={cta.text}
                variant={cta.variant}
                icon={cta.icon}
                height={46}
                textSize={14}
                fullWidth
                className={`home-cta-btn home-cta-${cta.variant}`}
                onClick={() => onIntent({ type: 'START_CURRENT_STAGE' })}
              />
            </div>
            <div data-guide-target="journey_stages_list" className="min-w-0 flex-1">
              <GameButton
                text={
                  completedStagesCount > 0
                    ? `همه مرحله‌ها (${toFaDigits(completedStagesCount)})`
                    : 'همه مرحله‌ها'
                }
                variant="glass"
                height={46}
                textSize={13}
                fullWidth
                className="home-cta-btn home-cta-secondary"
                onClick={() => onIntent({ type: 'OPEN_STAGES_LIST' })}
              />
            </div>
          </div>
        </div>
      </div>
    </HoverTiltSurface>
  );
}
