import { GameButton, GameSheet, GameText, SpellCheckIcon } from '@aispeaking/ui';

export interface LanguageLevelSheetProps {
  readonly visible: boolean;
  readonly userLevel: string | null;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass language-level explanation sheet, explaining how the conversation
 * is tuned to the learner's CEFR level and how to change it from Profile.
 */
export function LanguageLevelSheet({ visible, userLevel, onDismiss }: LanguageLevelSheetProps) {
  const displayLevel = userLevel && userLevel.trim().length > 0 ? userLevel.trim() : 'A1';

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="سطح زبان">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '14px 20px 20px',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '9999px',
            color: '#0A84FF',
            background: 'color-mix(in srgb, #0A84FF 16%, transparent)',
            border: '1.5px solid color-mix(in srgb, #0A84FF 60%, transparent)',
          }}
        >
          <SpellCheckIcon style={{ width: '28px', height: '28px' }} />
        </span>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <GameText size={19} bold align="center">
            سطح این گفتگو:{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {displayLevel}
            </span>
          </GameText>
          <GameText size={12.5} bold align="center" color="#64D2FF">
            هوش مصنوعی با مهارت زبانی تو هماهنگ شده
          </GameText>
        </div>

        <div style={cardStyle}>
          <GameText size={13.5} lineHeight={22} align="justify">
            من هوای سطحت رو دارم! تمام کلمه‌ها، اصطلاحات و سرعت ادای جملاتم دقیقاً بر اساس سطح «
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {displayLevel}
            </span>
            » برات تنظیم شده تا راحت و بدون دغدغه صحبت کنی و قدم‌به‌قدم پیشرفت کنی.
          </GameText>
        </div>

        <div
          style={{
            ...cardStyle,
            background: 'color-mix(in srgb, #0A84FF 14%, transparent)',
            border: '1.5px solid color-mix(in srgb, #0A84FF 50%, transparent)',
            borderRadius: '18px',
            gap: '10px',
          }}
        >
          <GameText size={15} bold>
            می‌خوای سطحت رو تغییر بدی؟
          </GameText>
          <GameText size={13.5} lineHeight={22} align="justify">
            خیلی راحته! هر وقت احساس کردی گفتگوها برات ساده یا خیلی چالشی شدن، کافیه بری به بخش
            پروفایل و از اونجا سطح دلخواهت رو انتخاب کنی تا بلافاصله همه‌چیز با سطح جدیدت هماهنگ
            بشه.
          </GameText>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 12px',
              borderRadius: '12px',
              background: 'color-mix(in srgb, #0A84FF 22%, transparent)',
              border: '1px solid color-mix(in srgb, #0A84FF 45%, transparent)',
            }}
          >
            <GameText size={12} bold color="#0A84FF">
              راه تغییر:
            </GameText>
            <GameText size={12} bold>
              صفحه پروفایل ← بخش سطح زبان انگلیسی ← دکمه تغییر
            </GameText>
          </div>
        </div>

        <GameButton text="متوجه شدم، بزن بریم!" variant="primary" onClick={onDismiss} fullWidth height={48} />
      </div>
    </GameSheet>
  );
}

const cardStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  width: '100%',
  boxSizing: 'border-box' as const,
  gap: '8px',
  padding: '16px',
  borderRadius: '20px',
  background: 'var(--game-panel-raised)',
  border: '1px solid var(--game-stroke)',
};
