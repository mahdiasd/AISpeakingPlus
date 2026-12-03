import { DoneIcon, GameSheet, GameText } from '@aispeaking/ui';

export interface LevelPickerBottomSheetProps {
  readonly visible: boolean;
  readonly currentLevel: string | null;
  readonly onLevelSelected: (level: string) => void;
  readonly onDismiss: () => void;
}

interface CefrLevelInfo {
  readonly code: string;
  readonly titleFa: string;
  readonly descriptionFa: string;
  readonly accent: string;
}

const CEFR_LEVELS: readonly CefrLevelInfo[] = [
  {
    code: 'A1',
    titleFa: 'مبتدی (Beginner)',
    descriptionFa: 'آشنایی با کلمات ساده، معرفی خود و اصطلاحات روزمره',
    accent: 'var(--game-sky)',
  },
  {
    code: 'A2',
    titleFa: 'پیش‌متوسط (Elementary)',
    descriptionFa: 'درک عبارات پرکاربرد و مکالمات ساده پیرامون کارهای روزانه',
    accent: 'var(--game-blue)',
  },
  {
    code: 'B1',
    titleFa: 'متوسط (Intermediate)',
    descriptionFa: 'مکالمه در موقعیت‌های سفر، کار و بیان تجربیات و اهداف',
    accent: 'var(--game-violet)',
  },
  {
    code: 'B2',
    titleFa: 'فوق‌متوسط (Upper-Intermediate)',
    descriptionFa: 'صحبت روان و موثر در بحث‌های فنی، اجتماعی و تخصصی',
    accent: 'var(--game-violet-deep)',
  },
  {
    code: 'C1',
    titleFa: 'پیشرفته (Advanced)',
    descriptionFa: 'درک آسان مفاهیم پیچیده و کاربرد منعطف و خلاقانه زبان',
    accent: 'var(--game-gold)',
  },
  {
    code: 'C2',
    titleFa: 'مسلط / بومی (Mastery)',
    descriptionFa: 'تسلط کامل، دقیق، سریع و بی‌وقفه در تمامی ابعاد زبان',
    accent: 'var(--game-gold-deep)',
  },
];

export function LevelPickerBottomSheet({
  visible,
  currentLevel,
  onLevelSelected,
  onDismiss,
}: LevelPickerBottomSheetProps) {
  const activeLevel = (currentLevel && currentLevel.trim().length > 0 ? currentLevel : 'A1').toUpperCase();

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="انتخاب سطح زبان">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '0 20px 24px',
        }}
      >
        <GameText size={18} bold align="center">
          سطح زبانت چیه؟
        </GameText>
        <GameText size={12} color="var(--game-text-secondary)" align="center">
          سطح انگلیسیت رو انتخاب کن تا مکالمه‌ها باهات هماهنگ بشن؛ بعداً هم هر وقت خواستی می‌تونی
          تغییرش بدی.
        </GameText>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '12px' }}>
          {CEFR_LEVELS.map((level) => {
            const isSelected = level.code === activeLevel;
            return (
              <button
                key={level.code}
                type="button"
                aria-label={`سطح ${level.code}`}
                aria-pressed={isSelected}
                onClick={() => onLevelSelected(level.code)}
                className="ai-pressable ai-pressable-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '13px 14px',
                  borderRadius: '18px',
                  background: isSelected ? 'var(--game-panel-raised)' : 'var(--game-panel-solid)',
                  border: `${isSelected ? 1.5 : 1}px solid ${
                    isSelected ? level.accent : 'var(--game-stroke)'
                  }`,
                  cursor: 'pointer',
                  textAlign: 'start',
                  font: 'inherit',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: `color-mix(in srgb, ${level.accent} ${isSelected ? 22 : 12}%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${level.accent} ${isSelected ? 75 : 25}%, transparent)`,
                    color: level.accent,
                    flexShrink: 0,
                  }}
                >
                  <GameText size={15} bold latin color={level.accent}>
                    {level.code}
                  </GameText>
                </span>

                <span style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1, minWidth: 0 }}>
                  <GameText size={14} bold={isSelected} color={isSelected ? 'var(--game-text-primary)' : 'var(--game-text-secondary)'}>
                    {level.titleFa}
                  </GameText>
                  <GameText size={11} lineHeight={16} color="var(--game-text-secondary)">
                    {level.descriptionFa}
                  </GameText>
                </span>

                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: isSelected ? level.accent : 'transparent',
                    border: isSelected ? 'none' : '1.5px solid var(--game-stroke-strong)',
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {isSelected ? <DoneIcon style={{ width: '14px', height: '14px' }} /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </GameSheet>
  );
}
