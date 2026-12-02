import { GameText, GemIcon, StarIcon, toFaDigits } from '@aispeaking/ui';

export interface StagesHeaderStatsCardProps {
  readonly totalStars: number;
  readonly maxStars: number;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly progressPercentage: number;
  readonly seasonTitle?: string;
}

export function StagesHeaderStatsCard({
  totalStars,
  maxStars,
  completedStages,
  totalStages,
  progressPercentage,
  seasonTitle = 'فصل اول: روزهای آغازین در لندن',
}: StagesHeaderStatsCardProps) {
  const clampedProgress = Math.max(0, Math.min(1, progressPercentage));
  const percentInt = Math.floor(clampedProgress * 100 + 1e-6);

  return (
    <section
      className="stage-season-summary ai-glass-surface"
      aria-label="خلاصه پیشرفت فصل"
    >
      <div className="stage-season-summary-row">
        <div className="stage-season-summary-info">
          <div className="stage-season-label">
            <GemIcon
              style={{ width: '14px', height: '14px', color: 'var(--game-gold)', flexShrink: 0 }}
            />
            <GameText size={13} bold color="var(--game-text-primary)" maxLines={1}>
              {seasonTitle}
            </GameText>
          </div>

          <div className="stage-stats-count-line">
            <GameText size={18} lineHeight={24} bold>
              {toFaDigits(completedStages)}
            </GameText>
            <GameText size={13} color="var(--game-text-secondary)">
              {`از ${toFaDigits(totalStages)} مرحله تکمیل شده`}
            </GameText>
          </div>
        </div>

        <div className="stage-stats-badges">
          <div className="stage-stars-capsule">
            <StarIcon
              style={{ width: '14px', height: '14px', color: 'var(--game-gold)', flexShrink: 0 }}
            />
            <GameText size={12} bold color="var(--game-gold)" maxLines={1}>
              {`${toFaDigits(totalStars)} / ${toFaDigits(maxStars)}`}
            </GameText>
          </div>

          <div className="stage-stats-percent-pill">
            <GameText size={12} bold color="var(--game-text-secondary)">
              {`٪${toFaDigits(percentInt)}`}
            </GameText>
          </div>
        </div>
      </div>

      <div
        className="stage-progress-track stage-progress-track--lg"
        role="progressbar"
        aria-label="درصد پیشرفت کل دوره"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentInt}
      >
        <div
          className="stage-progress-fill stage-progress-fill--season"
          style={{ transform: `scaleX(${clampedProgress})` }}
        />
      </div>
    </section>
  );
}
