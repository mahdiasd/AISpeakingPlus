import { memo } from 'react';
import type {
  LanguageLevel,
  PlacementEvaluationResult,
} from '@aispeaking/domain/models/placement';
import { GameButton, GameText } from '@aispeaking/ui';

export interface PlacementResultViewProps {
  readonly result: PlacementEvaluationResult;
  readonly onReviewClick: () => void;
  readonly onRetakeClick: () => void;
  readonly onFinishClick: () => void;
}

const LEVEL_GRADIENTS: Readonly<Record<LanguageLevel, readonly [string, string]>> = {
  A1: ['#10b981', '#059669'],
  A2: ['#06b6d4', '#0284c7'],
  B1: ['#3b82f6', '#1d4ed8'],
  B2: ['#6366f1', '#4338ca'],
  C1: ['#a855f7', '#7e22ce'],
  C2: ['#a855f7', '#7e22ce'],
};

export const PlacementResultView = memo(function PlacementResultView({
  result,
  onReviewClick,
  onRetakeClick,
  onFinishClick,
}: PlacementResultViewProps) {
  const [gradStart, gradEnd] = LEVEL_GRADIENTS[result.assignedLevel];

  return (
    <div className="placement-result-scroll">
      <div
        style={{
          marginTop: '8px',
          width: '100px',
          height: '100px',
          borderRadius: '9999px',
          background: `linear-gradient(135deg, ${gradStart}, ${gradEnd})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <GameText size={36} bold color="#ffffff">
          {result.assignedLevel}
        </GameText>
      </div>

      <div className="placement-result-card">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <GameText size={14} color="var(--pt-text-secondary)" align="center">
            {'سطحت مشخص شد! 🎉'}
          </GameText>

          <GameText size={18} bold color="var(--pt-text-primary)" align="center">
            {result.levelTitleFa}
          </GameText>

          <GameText
            size={13}
            lineHeight={22}
            color="var(--pt-text-secondary)"
            align="center"
          >
            {result.descriptionFa}
          </GameText>
        </div>
      </div>

      <div className="placement-stats-card">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <GameText size={20} bold color="var(--pt-sky)">
            {`${result.scorePercent}٪`}
          </GameText>
          <GameText size={12} color="var(--pt-text-secondary)">
            نمره کل
          </GameText>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <GameText size={20} bold color="#10b981">
            {`${result.correctCount} از ${result.totalCount}`}
          </GameText>
          <GameText size={12} color="var(--pt-text-secondary)">
            پاسخ‌های صحیح
          </GameText>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <GameText size={20} bold color="#ef4444">
            {String(result.wrongCount)}
          </GameText>
          <GameText size={12} color="var(--pt-text-secondary)">
            پاسخ‌های نادرست
          </GameText>
        </div>
      </div>

      <div
        style={{
          width: '100%',
          marginTop: '4px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <GameButton text="مرور سوالات و پاسخ‌ها" fullWidth onClick={onReviewClick} />

        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
          <div style={{ flex: 1 }}>
            <GameButton text="آزمون دوباره" variant="glass" fullWidth onClick={onRetakeClick} />
          </div>
          <div style={{ flex: 1 }}>
            <GameButton text="ثبت و بازگشت" fullWidth onClick={onFinishClick} />
          </div>
        </div>
      </div>
    </div>
  );
});
