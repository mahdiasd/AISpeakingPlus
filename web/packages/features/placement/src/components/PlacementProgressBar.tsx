import { memo } from 'react';
import { GameText } from '@aispeaking/ui';

export interface PlacementProgressBarProps {
  readonly currentIndex: number;
  readonly totalQuestions: number;
  readonly answeredCount: number;
}

export const PlacementProgressBar = memo(function PlacementProgressBar({
  currentIndex,
  totalQuestions,
  answeredCount,
}: PlacementProgressBarProps) {
  const fraction =
    totalQuestions > 0 ? Math.min(1, Math.max(0.001, (currentIndex + 1) / totalQuestions)) : 0.001;

  return (
    <div className="placement-progress-wrap">
      <div className="placement-progress-row">
        <GameText size={14} bold color="var(--pt-text-primary)">
          {`سوال ${currentIndex + 1} از ${totalQuestions}`}
        </GameText>

        <span className="placement-answered-pill">{`${answeredCount} پاسخ‌داده‌شده`}</span>
      </div>

      <div
        className="placement-progress-track"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={Math.max(1, totalQuestions)}
        aria-valuenow={currentIndex + 1}
        aria-label={`سوال ${currentIndex + 1} از ${totalQuestions}`}
      >
        <div
          className="placement-progress-fill"
          style={{ transform: `scaleX(${fraction})` }}
        />
      </div>
    </div>
  );
});
