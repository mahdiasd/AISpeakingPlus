import { CloseIcon } from '../icons/Icons.js';
import { GameText } from '../components/GameText.js';
import { toFaDigits } from '../utils/faDigits.js';
import type { GuideStep } from './types.js';

export interface AppGuideCardProps {
  readonly step: GuideStep;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly onNext: () => void;
  readonly onPrevious?: () => void;
  readonly onSkip: () => void;
}

export function AppGuideCard({
  step,
  stepIndex,
  totalSteps,
  onNext,
  onPrevious,
  onSkip,
}: AppGuideCardProps) {
  const isLast = stepIndex >= totalSteps - 1;

  return (
    <div
      dir="rtl"
      className="box-border flex w-full min-w-[260px] max-w-[310px] flex-col gap-2.5 rounded-[18px] border-[1.25px] border-[var(--game-gold)]/45 bg-[#FFFDF5] px-3.5 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.28)] dark:border-[var(--game-gold)]/55 dark:bg-[#1C1A17]/95"
    >
      {/* Header Row: Icon + Title + Step Counter + Close */}
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--game-gold)]/15 text-[var(--game-gold)]">
          {step.icon ?? (
            <span className="text-[13px]" aria-hidden="true">
              💡
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <GameText size={13.5} bold color="var(--game-gold)" maxLines={1}>
            {step.title}
          </GameText>
        </div>

        {totalSteps > 1 ? (
          <span className="shrink-0 rounded-lg bg-black/10 px-1.5 py-0.5 dark:bg-white/20">
            <GameText size={10} bold color="var(--game-text-secondary)">
              {`${toFaDigits(stepIndex + 1)} از ${toFaDigits(totalSteps)}`}
            </GameText>
          </span>
        ) : null}

        <button
          type="button"
          onClick={onSkip}
          aria-label="بستن"
          className="flex h-[22px] w-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[var(--game-text-muted)] transition-colors hover:bg-black/10 dark:hover:bg-white/10"
        >
          <CloseIcon style={{ width: '14px', height: '14px' }} />
        </button>
      </div>

      {/* Body Description */}
      <GameText
        size={12.5}
        lineHeight={19}
        color="var(--game-text-primary)"
        align="justify"
      >
        {step.description}
      </GameText>

      {/* Footer Actions: Skip + Previous + Next/Done */}
      <div className="flex items-center justify-between pt-0.5">
        <button
          type="button"
          onClick={onSkip}
          className="cursor-pointer rounded-md border-0 bg-transparent px-1.5 py-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
        >
          <GameText size={12} color="var(--game-text-secondary)">
            رد شدن
          </GameText>
        </button>

        <div className="flex items-center gap-2">
          {stepIndex > 0 && onPrevious ? (
            <button
              type="button"
              onClick={onPrevious}
              className="cursor-pointer rounded-md border-0 bg-transparent px-1.5 py-1 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
            >
              <GameText size={12} color="var(--game-text-secondary)">
                قبلی
              </GameText>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onNext}
            className="cursor-pointer rounded-[10px] border-0 bg-[var(--game-gold)] px-3.5 py-1.5 shadow-sm transition-transform active:scale-95"
          >
            <GameText
              size={12}
              bold
              color="var(--game-bg-ink, #FFFFFF)"
              className="text-white dark:text-black"
            >
              {isLast ? 'حله، متوجه شدم!' : 'بعدی'}
            </GameText>
          </button>
        </div>
      </div>
    </div>
  );
}
