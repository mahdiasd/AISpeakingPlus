import { useState, type ReactNode } from 'react';
import type { Stage } from '@aispeaking/domain/models/stage';
import {
  ArrowLeftIcon,
  CrownIcon,
  GameAvatar,
  GameStars,
  GameText,
  GlassCard,
  GlassCardCta,
  type GlassCardTone,
  LockIcon,
  toFaDigits,
} from '@aispeaking/ui';

export interface StageListItemCardProps {
  readonly stage: Stage;
  readonly isActiveCurrentStage: boolean;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly onStageClick: (stage: Stage) => void;
}

function resolveCardTone(
  stage: Stage,
  isActive: boolean,
  hasPlayed: boolean,
): GlassCardTone {
  if (isActive) return 'blue';
  if (hasPlayed) return 'gold';
  switch (stage.lockStatus) {
    case 'LOCKED_SUBSCRIPTION':
      return 'ruby';
    case 'LOCKED_REGISTRATION':
      return 'violet';
    case 'LOCKED_PREVIOUS_STAGE':
      return 'slate';
    case 'UNLOCKED':
      return 'sky';
  }
}

function resolveCtaConfig(
  stage: Stage,
  isActive: boolean,
  hasPlayed: boolean,
): { readonly label: string; readonly tone: GlassCardTone; readonly icon?: ReactNode } {
  const arrowIcon = <ArrowLeftIcon style={{ width: '15px', height: '15px', opacity: 0.72 }} />;

  if (isActive) {
    return {
      label: 'ادامه مکالمه',
      tone: 'blue',
      icon: arrowIcon,
    };
  }
  switch (stage.lockStatus) {
    case 'LOCKED_SUBSCRIPTION':
      return {
        label: 'ویژه اشتراک',
        tone: 'ruby',
        icon: <CrownIcon style={{ width: '15px', height: '15px', opacity: 0.85 }} />,
      };
    case 'LOCKED_REGISTRATION':
      return {
        label: 'ورود به حساب',
        tone: 'violet',
        icon: arrowIcon,
      };
    case 'LOCKED_PREVIOUS_STAGE':
      return {
        label: 'قفل',
        tone: 'slate',
        icon: <LockIcon style={{ width: '14px', height: '14px', opacity: 0.65 }} />,
      };
    case 'UNLOCKED':
      return hasPlayed
        ? {
            label: 'تکرار مرحله',
            tone: 'gold',
            icon: arrowIcon,
          }
        : {
            label: 'شروع',
            tone: 'sky',
            icon: arrowIcon,
          };
  }
}

export function StageListItemCard({
  stage,
  isActiveCurrentStage,
  onStageClick,
}: StageListItemCardProps) {
  const [thumbError, setThumbError] = useState(false);

  const isLocked = stage.lockStatus !== 'UNLOCKED';
  const starsEarned = stage.userProgress?.stars ?? 0;
  const hasPlayed = starsEarned > 0;
  const isSubscriptionLocked = stage.lockStatus === 'LOCKED_SUBSCRIPTION';

  const cardTone = resolveCardTone(stage, isActiveCurrentStage, hasPlayed);
  const cta = resolveCtaConfig(stage, isActiveCurrentStage, hasPlayed);

  const briefingText = stage.briefingFa.trim() || stage.title;
  const showThumb = stage.backgroundUrl.trim().length > 0 && !thumbError;

  return (
    <div
      className="stage-grid-cell"
      data-stage-id={stage.id}
      data-active-stage={isActiveCurrentStage ? 'true' : undefined}
    >
      <GlassCard
        tone={cardTone}
        borderRadius={24}
        interactive
        tilt={isActiveCurrentStage}
        tiltDeg={5}
        glareRadius={240}
        onClick={() => onStageClick(stage)}
        className="stage-item-card"
        contentClassName="stage-item-card-inner"
      >
        {/* Top Row: Clean Icon/Avatar Box + Status */}
        <div className="stage-item-top-row">
          <div className="stage-item-identity">
            <div
              className={`stage-item-thumb ${isActiveCurrentStage ? 'stage-item-thumb--active' : ''}`}
            >
              {showThumb ? (
                <img
                  src={stage.backgroundUrl}
                  alt={stage.titleFa}
                  loading="lazy"
                  decoding="async"
                  onError={() => setThumbError(true)}
                  className="stage-item-thumb-img"
                />
              ) : (
                <div className="stage-item-thumb-fallback">
                  <GameAvatar
                    name={stage.characterName}
                    imageUrl={stage.characterAvatarUrl}
                    size={34}
                  />
                </div>
              )}

              {isLocked ? (
                <div className="stage-item-thumb-scrim" aria-hidden="true">
                  {isSubscriptionLocked ? (
                    <CrownIcon
                      style={{ width: '18px', height: '18px', color: 'var(--game-gold)' }}
                    />
                  ) : (
                    <LockIcon style={{ width: '18px', height: '18px', color: '#FFFFFF' }} />
                  )}
                </div>
              ) : null}
            </div>

            <GameText
              size={12}
              lineHeight={16}
              latin
              color="var(--game-text-muted)"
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
            <GameStars stars={starsEarned} size={15} spacing={2} />
          ) : null}
        </div>

        {/* Middle: Clean Title + 2-Line Description */}
        <div
          className="stage-item-copy"
          style={{ opacity: isLocked && !isActiveCurrentStage ? 0.76 : 1 }}
        >
          <GameText
            size={17}
            lineHeight={24}
            bold
            color={isLocked ? 'var(--game-text-secondary)' : 'var(--game-text-primary)'}
            maxLines={1}
          >
            {stage.titleFa}
          </GameText>
          <GameText
            size={13}
            lineHeight={20}
            color="var(--game-text-secondary)"
            maxLines={2}
          >
            {briefingText}
          </GameText>
        </div>

        {/* Bottom: Score (when played) + AI Canvas Translucent Glass CTA */}
        <div className="stage-item-footer">
          {hasPlayed ? (
            <GameText size={11} lineHeight={16} color="var(--game-gold)">
              {`بهترین امتیاز: ${toFaDigits(stage.userProgress?.bestScore ?? 0)}`}
            </GameText>
          ) : null}

          <GlassCardCta
            label={cta.label}
            tone={cta.tone}
            trailingIcon={cta.icon}
            className="stage-item-cta-full"
          />
        </div>
      </GlassCard>
    </div>
  );
}
