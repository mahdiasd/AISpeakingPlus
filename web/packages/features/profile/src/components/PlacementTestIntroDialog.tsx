import { GameButton, GameModal, GameText } from '@aispeaking/ui';

export interface PlacementTestIntroDialogProps {
  readonly visible: boolean;
  readonly onStart: () => void;
  readonly onDismiss: () => void;
}

const BULLETS = [
  '• سطح فعلی زبان انگلیسی‌ات (از A1 تا C1) با دقت مشخص می‌شود.',
  '• هر زمان بخواهی می‌توانی آزمون را زودتر به پایان برسانی.',
  '• نتیجه در پروفایلت ثبت می‌شود تا تمرین‌ها متناسب با سطحت باشند.',
];

export function PlacementTestIntroDialog({
  visible,
  onStart,
  onDismiss,
}: PlacementTestIntroDialogProps) {
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="آزمون تعیین سطح">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '22px' }}>
        <GameText size={18} bold>
          آزمون تعیین سطح
        </GameText>

        <GameText size={13.5} lineHeight={22} color="var(--game-text-secondary)">
          این آزمون ۲۰ سؤال چهارگزینه‌ای دارد و حدود ۵ دقیقه زمان می‌برد.
        </GameText>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {BULLETS.map((bullet) => (
            <GameText key={bullet} size={12.5} lineHeight={20} color="var(--game-text-secondary)">
              {bullet}
            </GameText>
          ))}
        </div>

        <GameButton text="شروع آزمون" fullWidth onClick={onStart} />
        <GameButton
          text="انصراف"
          variant="glass"
          height={46}
          textSize={14}
          fullWidth
          onClick={onDismiss}
        />
      </div>
    </GameModal>
  );
}
