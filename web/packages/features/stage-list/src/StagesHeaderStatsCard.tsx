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
    <section className="stage-stats-card ai-glass-surface" aria-label="خلاصه پیشرفت فصل">
      <div className="stage-stats-card-glow" aria-hidden="true" />

      <div className="stage-stats-card-body">
        <div className="stage-stats-top-row">
          <div className="stage-season-pill">
            <GemIcon style={{ width: '13px', height: '13px', color: 'var(--game-gold)', flexShrink: 0 }} />
            <GameText size={12} bold color="var(--game-gold)" maxLines={1}>
              {seasonTitle}
            </GameText>
          </div>

          <div className="stage-stars-capsule">
            <StarIcon style={{ width: '15px', height: '15px', color: 'var(--game-gold)', flexShrink: 0 }} />
            <GameText size={13} bold color="var(--game-gold)" maxLines={1}>
              {`${toFaDigits(totalStars)} / ${toFaDigits(maxStars)}`}
            </GameText>
          </div>
        </div>

        <div className="stage-stats-middle-row">
          <div className="stage-stats-count-col">
            <GameText size={12} color="var(--game-text-secondary)">
              پیشرفت ماجراجویی مکالمه
            </GameText>
            <div className="stage-stats-count-line">
              <GameText size={24} lineHeight={30} bold>
                {toFaDigits(completedStages)}
              </GameText>
              <GameText
                size={14}
                bold
                color="var(--game-text-secondary)"
                style={{ paddingBottom: '2px' }}
              >
                {`از ${toFaDigits(totalStages)} مرحله تکمیل شده`}
              </GameText>
            </div>
          </div>

          <div className="stage-stats-percent-pill">
            <GameText size={14} bold color="var(--game-blue)">
              {`٪${toFaDigits(percentInt)}`}
            </GameText>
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
      </div>
    </section>
  );
}
