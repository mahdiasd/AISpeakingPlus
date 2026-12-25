import { AppGuideHost, type GuideStep } from '@aispeaking/ui';

export const HOME_GUIDE_STEPS: readonly GuideStep[] = [
  {
    key: 'journey_active_stage',
    title: 'مرحله فعلی تو',
    description:
      'اینجا مرحله فعلی توست؛ دکمه رو بزن تا مکالمه رو شروع کنیم.',
    alignment: 'top',
    cornerRadius: 16,
  },
  {
    key: 'journey_stages_list',
    title: 'فهرست مرحله‌ها',
    description:
      'از اینجا می‌تونی همه مرحله‌ها رو یکجا ببینی و پیشرفتت رو دنبال کنی.',
    alignment: 'top',
    cornerRadius: 16,
  },
  {
    key: 'home_leitner',
    title: 'جعبه لایتنر',
    description:
      'لغت‌هایی که در مکالمه‌ها ذخیره می‌کنی اینجا جمع می‌شوند تا هر روز با فلش‌کارت مرورشون کنی.',
    alignment: 'auto',
    cornerRadius: 22,
  },
  {
    key: 'home_leaderboard',
    title: 'ستاره‌ها و رده‌بندی',
    description:
      'مجموع ستاره‌هایی که گرفتی اینجاست؛ با زدنش می‌تونی جدول برترین‌ها و جایگاهت رو ببینی.',
    alignment: 'bottom',
    cornerRadius: 20,
  },
  {
    key: 'home_profile',
    title: 'پروفایل و تنظیمات',
    description:
      'از اینجا می‌تونی سطح زبانت رو تغییر بدی، آزمون تعیین سطح بدی و تنظیمات اپ رو عوض کنی.',
    alignment: 'bottom',
    cornerRadius: 20,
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
