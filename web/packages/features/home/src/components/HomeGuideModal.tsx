import { AppGuideHost, PlayIcon, RoadmapIcon, type GuideStep } from '@aispeaking/ui';

const HOME_GUIDE_STEPS: readonly GuideStep[] = [
  {
    key: 'journey_active_stage',
    title: 'مرحله فعلی تو',
    description:
      'این مرحله داستان و تمرین فعلیته. دکمه رو بزن تا باهم مکالمه رو شروع کنیم!',
    icon: <PlayIcon style={{ width: '15px', height: '15px' }} />,
    alignment: 'top',
    cornerRadius: 16,
  },
  {
    key: 'journey_stages_list',
    title: 'فهرست مرحله‌ها',
    description:
      'از اینجا می‌تونی همه مرحله‌ها رو یکجا ببینی و میزان پیشرفتت رو چک کنی.',
    icon: <RoadmapIcon style={{ width: '15px', height: '15px' }} />,
    alignment: 'top',
    cornerRadius: 16,
  },
];

export interface HomeGuideModalProps {
  readonly visible: boolean;
  readonly stepIndex: number;
  readonly onNext: () => void;
  readonly onPrevious: () => void;
  readonly onSkip: () => void;
}

export function HomeGuideModal({
  visible,
  stepIndex,
  onNext,
  onPrevious,
  onSkip,
}: HomeGuideModalProps) {
  return (
    <AppGuideHost
      visible={visible}
      steps={HOME_GUIDE_STEPS}
      stepIndex={stepIndex}
      onNext={onNext}
      onPrevious={onPrevious}
      onSkip={onSkip}
    />
  );
}
