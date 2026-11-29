import { useState } from 'react';
import type { Stage } from '@aispeaking/domain/models/stage';
import {
  CrownIcon,
  GameAvatar,
  GameChip,
  GameStars,
  GameText,
  LockIcon,
  PlayIcon,
  RefreshIcon,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';

export interface StageListItemCardProps {
  readonly stage: Stage;
  readonly isActiveCurrentStage: boolean;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly onStageClick: (stage: Stage) => void;
}

function getSecondaryHint(stage: Stage, hasPlayed: boolean, isActive: boolean): string {
  if (hasPlayed) {
    return `بهترین امتیاز: ${toFaDigits(stage.userProgress?.bestScore ?? 0)}`;
  }
  if (isActive) {
    return 'آماده شروع مکالمه';
  }
  switch (stage.lockStatus) {
    case 'LOCKED_PREVIOUS_STAGE':
      return 'اول مرحله قبل رو تموم کن';
    case 'LOCKED_REGISTRATION':
      return 'نیاز به ورود به حساب';
    case 'LOCKED_SUBSCRIPTION':
      return 'نیاز به اشتراک ویژه';
    case 'UNLOCKED':
      return 'مرحله آزاد';
  }
}

export function StageListItemCard({
  stage,
  isActiveCurrentStage,
  isFirst,
  isLast,
  onStageClick,
}: StageListItemCardProps) {
  const [thumbError, setThumbError] = useState(false);

  const isLocked = stage.lockStatus !== 'UNLOCKED';
  const starsEarned = stage.userProgress?.stars ?? 0;
  const hasPlayed = starsEarned > 0;
  const isSubscriptionLocked = stage.lockStatus === 'LOCKED_SUBSCRIPTION';

  const avatarRing = isActiveCurrentStage
    ? 'var(--game-blue)'
    : hasPlayed
      ? 'color-mix(in srgb, var(--game-gold) 85%, transparent)'
      : 'var(--game-stroke)';

  const trackVariantClass = isLast
    ? hasPlayed
      ? 'timeline-track--last-gold'
      : 'timeline-track--last-default'
    : hasPlayed
      ? 'timeline-track--gold'
      : isActiveCurrentStage
        ? 'timeline-track--active'
        : 'timeline-track--default';

  const nodeVariantClass = isActiveCurrentStage
    ? 'timeline-node-disc--active'
    : hasPlayed
      ? 'timeline-node-disc--played'
      : isSubscriptionLocked
        ? 'timeline-node-disc--subscription'
        : isLocked
          ? 'timeline-node-disc--locked'
          : 'timeline-node-disc--unlocked';

  const cardVariantClass = isActiveCurrentStage
    ? 'stage-item-card--active'
    : hasPlayed
      ? 'stage-item-card--played'
      : isLocked
        ? 'stage-item-card--locked'
        : 'stage-item-card--unlocked';

  const briefingText = stage.briefingFa.trim() || stage.title;
  const targetText = getSecondaryHint(stage, hasPlayed, isActiveCurrentStage);
  const showThumb = stage.backgroundUrl.trim().length > 0 && !thumbError;

  return (
    <div
      className="stage-timeline-row"
      data-stage-id={stage.id}
      data-active-stage={isActiveCurrentStage ? 'true' : undefined}
    >
      {/* Timeline Track + Node */}
      <div className="stage-timeline-rail" aria-hidden="true">
        <div
          className={[
            'stage-timeline-track',
            trackVariantClass,
            isFirst ? 'stage-timeline-track--first' : '',
            isLast ? 'stage-timeline-track--last' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />

        <div className="stage-timeline-node-wrap">
          {isActiveCurrentStage ? <span className="stage-timeline-pulse-ring" /> : null}

          <div
            className={`stage-timeline-node-disc ${nodeVariantClass} ${isActiveCurrentStage ? 'stage-timeline-node-disc--lg' : ''}`}
          >
            {isActiveCurrentStage ? (
              <PlayIcon style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            ) : hasPlayed ? (
              <StarIcon style={{ width: '16px', height: '16px', color: '#1F1600' }} />
            ) : isSubscriptionLocked ? (
              <CrownIcon style={{ width: '15px', height: '15px', color: 'var(--game-gold)' }} />
            ) : isLocked ? (
              <LockIcon
                style={{ width: '13px', height: '13px', color: 'var(--game-text-secondary)' }}
              />
            ) : (
              <GameText size={14} bold color="#FFFFFF">
                {toFaDigits(stage.orderIndex)}
              </GameText>
            )}
          </div>
        </div>
      </div>

      {/* Apple Frosted Glass Card */}
      <button
        type="button"
        onClick={() => onStageClick(stage)}
        className={`stage-item-card ai-glass-surface ai-pressable ai-pressable-hover ${cardVariantClass}`}
      >
        <div
          className="stage-item-card-inner"
          style={{ opacity: isLocked && !isActiveCurrentStage ? 0.8 : 1 }}
        >
          {/* Top Row: Character Identity + Active / Stars / Crown Badge */}
          <div className="stage-item-top-row">
            <div className="stage-item-character">
              <GameAvatar
                name={stage.characterName}
                imageUrl={stage.characterAvatarUrl}
                size={28}
                ringColor={avatarRing}
              />
              <GameText
                size={12}
                latin
                bold
                color={hasPlayed ? 'var(--game-gold)' : 'var(--game-text-secondary)'}
                maxLines={1}
              >
                {stage.characterName}
              </GameText>
            </div>

            {isActiveCurrentStage ? (
              <span className="stage-active-badge">
                <GameText size={11} lineHeight={16} bold color="var(--game-blue)">
                  مرحله فعلی تو
                </GameText>
              </span>
            ) : hasPlayed ? (
              <GameStars stars={starsEarned} size={17} spacing={2} />
            ) : isSubscriptionLocked ? (
              <span className="stage-sub-badge">
                <CrownIcon style={{ width: '13px', height: '13px', color: 'var(--game-gold)' }} />
                <GameText size={11} lineHeight={16} bold color="var(--game-gold)">
                  اشتراک ویژه
                </GameText>
              </span>
            ) : null}
          </div>

          {/* Middle Section: Cartoon Artwork Thumbnail + Title & Briefing */}
          <div className="stage-item-middle-row">
            <div
              className={`stage-item-thumb ${isActiveCurrentStage ? 'stage-item-thumb--active' : ''}`}
            >
              {showThumb ? (
                <img
                  src={stage.backgroundUrl}
                  alt={stage.titleFa}
                  loading="lazy"
                  onError={() => setThumbError(true)}
                  className="stage-item-thumb-img"
                />
              ) : null}

              {isLocked ? (
                <div className="stage-item-thumb-scrim" aria-hidden="true">
                  {isSubscriptionLocked ? (
                    <CrownIcon
                      style={{ width: '20px', height: '20px', color: 'var(--game-gold)' }}
                    />
                  ) : (
                    <LockIcon style={{ width: '20px', height: '20px', color: '#FFFFFF' }} />
                  )}
                </div>
              ) : null}
            </div>

            <div className="stage-item-copy">
              <GameText
                size={15}
                lineHeight={22}
                bold
                color={isLocked ? 'var(--game-text-secondary)' : 'var(--game-text-primary)'}
                maxLines={1}
              >
                {stage.titleFa}
              </GameText>
              <GameText
                size={12}
                lineHeight={18}
                color="var(--game-text-secondary)"
                maxLines={2}
              >
                {briefingText}
              </GameText>
            </div>
          </div>

          {/* Bottom Row: Hint + Action CTA */}
          <div className="stage-item-bottom-row">
            <GameText
              size={11}
              lineHeight={16}
              color={isActiveCurrentStage ? 'var(--game-sky)' : 'var(--game-text-muted)'}
              maxLines={1}
              style={{ minWidth: 0 }}
            >
              {targetText}
            </GameText>

            {isActiveCurrentStage ? (
              <span className="stage-active-cta">
                <PlayIcon style={{ width: '13px', height: '13px', color: '#FFFFFF' }} />
                <GameText size={12} lineHeight={16} bold color="#FFFFFF">
                  ادامه مکالمه
                </GameText>
              </span>
            ) : stage.lockStatus === 'LOCKED_SUBSCRIPTION' ? (
              <GameChip
                text="ویژه اشتراک"
                accent="gold"
                active
                icon={<CrownIcon style={{ width: '14px', height: '14px' }} />}
              />
            ) : stage.lockStatus === 'LOCKED_REGISTRATION' ? (
              <GameChip text="ورود به حساب" accent="violet" active />
            ) : stage.lockStatus === 'LOCKED_PREVIOUS_STAGE' ? (
              <GameChip
                text="قفل"
                accent="secondary"
                active={false}
                icon={<LockIcon style={{ width: '14px', height: '14px' }} />}
              />
            ) : hasPlayed ? (
              <GameChip
                text="تکرار مرحله"
                accent="sky"
                active={false}
                icon={<RefreshIcon style={{ width: '14px', height: '14px' }} />}
              />
            ) : (
              <GameChip
                text="شروع"
                accent="sky"
                active={false}
                icon={<PlayIcon style={{ width: '14px', height: '14px' }} />}
              />
            )}
          </div>
        </div>
      </button>
    </div>
  );
}
