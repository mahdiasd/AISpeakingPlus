import { LockIcon, toFaDigits } from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';

export interface HomeDesktopStepperProps {
  readonly stages: readonly Stage[];
  readonly currentStageId: string;
  readonly onStageClick: (stage: Stage) => void;
}

export function HomeDesktopStepper({
  stages,
  currentStageId,
  onStageClick,
}: HomeDesktopStepperProps) {
  if (stages.length === 0) return null;

  return (
    <nav className="home-desktop-stepper-wrap" aria-label="مسیر مراحل پیش‌رو">
      <div className="home-desktop-stepper ai-glass-surface">
        {stages.map((stage) => {
          const isActive = stage.id === currentStageId;
          const isLocked = stage.lockStatus !== 'UNLOCKED';
          const paddedIndex = toFaDigits(String(stage.orderIndex).padStart(2, '0'));
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onStageClick(stage)}
              className={`home-stepper-item ai-pressable${isActive ? ' active' : ''}${isLocked ? ' locked' : ''}`}
            >
              <span>{`${paddedIndex} ${stage.titleFa}`}</span>
              {isLocked ? (
                <LockIcon style={{ width: '13px', height: '13px', opacity: 0.7 }} />
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
