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
      style={{
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
      }}
      className="box-border flex w-full min-w-[250px] max-w-[300px] flex-col gap-2.5 rounded-[20px] border border-[#0A84FF]/25 bg-white/88 px-3.5 py-3 shadow-[0_16px_40px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-[#38BDF8]/30 dark:bg-[#181C24]/85 dark:shadow-[0_16px_40px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.16)]"
    >
      {/* Header Row: Icon + Title + Step Counter + Close */}
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--game-blue)]/14 text-[var(--game-blue)] dark:bg-[var(--game-sky)]/16 dark:text-[var(--game-sky)]">
          {step.icon ?? (
            <span className="text-[13px]" aria-hidden="true">
              💡
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <GameText size={13.5} bold color="var(--game-text-primary)" maxLines={1}>
            {step.title}
          </GameText>
        </div>

        {totalSteps > 1 ? (
          <span className="shrink-0 rounded-lg bg-black/6 px-1.5 py-0.5 dark:bg-white/12">
            <GameText size={10} bold color="var(--game-text-secondary)">
              {`${toFaDigits(stepIndex + 1)} از ${toFaDigits(totalSteps)}`}
            </GameText>
          </span>
        ) : null}

        <button
          type="button"
          onClick={onSkip}
          aria-label="بستن"
          className="flex h-[22px] w-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[var(--game-text-muted)] transition-colors hover:bg-black/8 dark:hover:bg-white/10"
        >
          <CloseIcon style={{ width: '14px', height: '14px' }} />
        </button>
      </div>

      {/* Body Description */}
      <GameText
        size={12.5}
        lineHeight={20}
        color="var(--game-text-secondary)"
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
            className="cursor-pointer rounded-[11px] border-0 bg-[var(--game-blue)] px-3.5 py-1.5 shadow-[0_4px_12px_rgba(10,132,255,0.3)] transition-transform duration-150 active:scale-[0.97]"
          >
            <GameText size={12} bold color="#FFFFFF">
              {isLast ? 'متوجه شدم' : 'بعدی'}
            </GameText>
          </button>
        </div>
      </div>
    </div>
  );
}
