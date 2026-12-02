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

  return (
    <div
      className={[
        'phase-section-header',
        isFirstPhase ? 'phase-section-header--first' : 'phase-section-header--spaced',
      ].join(' ')}
    >
      <div className="phase-section-top">
        <div className="phase-section-title-group">
          <span
            className={`phase-badge-pill ${isPhaseCompleted ? 'phase-badge-pill--gold' : 'phase-badge-pill--neutral'}`}
          >
            {isPhaseCompleted ? (
              <CheckIcon style={{ width: '12px', height: '12px', color: 'var(--game-gold)' }} />
            ) : null}
            <GameText
              size={11}
              lineHeight={16}
              bold
              color={isPhaseCompleted ? 'var(--game-gold)' : 'var(--game-text-secondary)'}
            >
              {`فاز ${toFaDigits(phaseNumber)}`}
            </GameText>
          </span>

          <GameText size={17} lineHeight={24} bold maxLines={1}>
            {phaseTitleFa}
          </GameText>
        </div>

        <GameText
          size={12}
          lineHeight={16}
          bold
          color={isPhaseCompleted ? 'var(--game-gold)' : 'var(--game-text-muted)'}
        >
          {isPhaseCompleted
            ? 'تکمیل شد ✨'
            : `${toFaDigits(completedStages)} از ${toFaDigits(totalStages)}`}
        </GameText>
      </div>
    </div>
  );
}
