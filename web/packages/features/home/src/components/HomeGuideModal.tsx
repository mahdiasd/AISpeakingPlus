import { GameButton, GameModal, GameText, PlayIcon, RoadmapIcon } from '@aispeaking/ui';

const GUIDE_STEPS = [
  {
    key: 'journey_active_stage',
    title: 'مرحله فعلی تو',
    description:
      'این مرحله داستان و تمرین فعلیته. دکمه رو بزن تا باهم مکالمه رو شروع کنیم!',
  },
  {
    key: 'journey_stages_list',
    title: 'فهرست مرحله‌ها',
    description:
      'از اینجا می‌تونی همه مرحله‌ها رو یکجا ببینی و میزان پیشرفتت رو چک کنی.',
  },
] as const;

export interface HomeGuideModalProps {
  readonly visible: boolean;
  readonly stepIndex: number;
  readonly onNext: () => void;
  readonly onSkip: () => void;
}

export function HomeGuideModal({ visible, stepIndex, onNext, onSkip }: HomeGuideModalProps) {
  const activeGuide = visible ? GUIDE_STEPS[stepIndex] : undefined;

  return (
    <GameModal
      visible={Boolean(activeGuide)}
      onDismiss={onNext}
      ariaLabel={activeGuide?.title}
    >
      {activeGuide ? (
        <div className="flex flex-col gap-3 p-[18px]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--game-support-badge-bg)] text-[var(--game-blue)]">
              {stepIndex === 0 ? (
                <PlayIcon style={{ width: '16px', height: '16px' }} />
              ) : (
                <RoadmapIcon style={{ width: '16px', height: '16px' }} />
              )}
            </div>
            <GameText size={15} bold>
              {activeGuide.title}
            </GameText>
          </div>
          <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
            {activeGuide.description}
          </GameText>
          <div className="flex justify-end gap-2">
            <GameButton
              text="رد کردن"
              variant="glass"
              height={38}
              textSize={12}
              onClick={onSkip}
            />
            <GameButton
              text={stepIndex === 0 ? 'بعدی' : 'متوجه شدم'}
              variant="primary"
              height={38}
              textSize={12}
              onClick={onNext}
            />
          </div>
        </div>
      ) : null}
    </GameModal>
  );
}
