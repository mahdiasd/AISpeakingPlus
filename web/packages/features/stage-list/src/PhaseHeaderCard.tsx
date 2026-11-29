import { CheckIcon, GameText, toFaDigits } from '@aispeaking/ui';

export interface PhaseHeaderCardProps {
  readonly phaseNumber: number;
  readonly phaseTitleFa: string;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly isFirstPhase?: boolean;
}

export function PhaseHeaderCard({
  phaseNumber,
  phaseTitleFa,
  completedStages,
  totalStages,
  isFirstPhase = false,
}: PhaseHeaderCardProps) {
  const isPhaseCompleted = totalStages > 0 && completedStages >= totalStages;
  const progress = totalStages > 0 ? Math.max(0, Math.min(1, completedStages / totalStages)) : 0;

  return (
    <div
      className={[
        'phase-header-card',
        'ai-glass-surface',
        isPhaseCompleted ? 'phase-header-card--completed' : 'phase-header-card--active',
        isFirstPhase ? 'phase-header-card--first' : 'phase-header-card--spaced',
      ].join(' ')}
    >
      <div
        className={`phase-header-rim ${isPhaseCompleted ? 'phase-header-rim--gold' : 'phase-header-rim--blue'}`}
        aria-hidden="true"
      />

      <div className="phase-header-body">
        <div className="phase-header-top-row">
          <div
            className={`phase-orb ${isPhaseCompleted ? 'phase-orb--gold' : 'phase-orb--blue'}`}
            aria-hidden="true"
          >
            {isPhaseCompleted ? (
              <CheckIcon style={{ width: '20px', height: '20px', color: '#1F1600' }} />
            ) : (
              <GameText size={16} bold color="#FFFFFF">
                {toFaDigits(phaseNumber)}
              </GameText>
            )}
          </div>

          <div className="phase-title-col">
            <span
              className={`phase-micro-pill ${isPhaseCompleted ? 'phase-micro-pill--gold' : 'phase-micro-pill--blue'}`}
            >
              <GameText
                size={10}
                lineHeight={14}
                bold
                color={isPhaseCompleted ? 'var(--game-gold)' : 'var(--game-sky)'}
              >
                {`فاز ${toFaDigits(phaseNumber)}`}
              </GameText>
            </span>

            <GameText size={15} lineHeight={22} bold maxLines={1}>
              {phaseTitleFa}
            </GameText>
          </div>

          {isPhaseCompleted ? (
            <div className="phase-status-chip phase-status-chip--completed">
              <GameText size={11} lineHeight={16} bold color="var(--game-gold)">
                تکمیل شد ✨
              </GameText>
            </div>
          ) : (
            <div className="phase-status-chip phase-status-chip--progress">
              <GameText size={11} lineHeight={16} bold color="var(--game-text-secondary)">
                {`${toFaDigits(completedStages)} از ${toFaDigits(totalStages)}`}
              </GameText>
            </div>
          )}
        </div>

        <div
          className="stage-progress-track stage-progress-track--sm"
          role="progressbar"
          aria-label={`پیشرفت فاز ${toFaDigits(phaseNumber)}`}
          aria-valuemin={0}
          aria-valuemax={totalStages}
          aria-valuenow={completedStages}
        >
          <div
            className={`stage-progress-fill ${isPhaseCompleted ? 'stage-progress-fill--gold' : 'stage-progress-fill--blue'}`}
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>
    </div>
  );
}
