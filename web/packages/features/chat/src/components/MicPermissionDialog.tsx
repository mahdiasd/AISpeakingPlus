import { GameButton, GameModal, GameText, MicrophoneIcon } from '@aispeaking/ui';

export interface MicPermissionDialogProps {
  readonly visible: boolean;
  readonly isPermanentlyDenied: boolean;
  readonly onGrant: () => void;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass microphone-permission modal with iOS WebKit guidance and a
 * permanently-denied troubleshooting state.
 */
export function MicPermissionDialog({
  visible,
  isPermanentlyDenied,
  onGrant,
  onDismiss,
}: MicPermissionDialogProps) {
  const accent = isPermanentlyDenied ? '#FF453A' : '#0A84FF';

  return (
    <GameModal visible={visible} onDismiss={onDismiss} dismissOnScrimClick={false} ariaLabel="دسترسی به میکروفون">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '24px',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '68px',
            height: '68px',
            borderRadius: '9999px',
            color: accent,
            background: `color-mix(in srgb, ${accent} 16%, transparent)`,
            border: `1.5px solid color-mix(in srgb, ${accent} 65%, transparent)`,
          }}
        >
          <MicrophoneIcon style={{ width: '34px', height: '34px' }} />
        </span>

        <GameText size={20} bold align="center">
          دسترسی به میکروفون
        </GameText>
        <GameText size={14} lineHeight={22} align="center" color="var(--game-text-secondary)">
          برای اینکه بتونی انگلیسی صحبت کنی و تلفظت سنجیده بشه، لازمه صدات رو بشنویم.
        </GameText>

        {isPermanentlyDenied ? (
          <div style={{ ...cardStyle, background: 'color-mix(in srgb, #FF453A 8%, transparent)', border: '1px solid color-mix(in srgb, #FF453A 35%, transparent)' }}>
            <GameText size={13} bold color="#FF453A">
              دسترسی مسدود شده است
            </GameText>
            <GameText size={13} lineHeight={20} color="var(--game-text-secondary)">
              لطفاً از طریق علامت قفل در کنار آدرس سایت یا تنظیمات دستگاه، دسترسی میکروفون را فعال
              کن و سپس دکمه زیر را بزن.
            </GameText>
          </div>
        ) : (
          <div style={cardStyle}>
            <GameText size={13} bold color="#0A84FF">
              چطوری فعالش کنم؟
            </GameText>
            <GameText size={13} lineHeight={20} color="var(--game-text-secondary)">
              ۱. روی دکمه «اجازه دادن» در پایین بزن.
            </GameText>
            <GameText size={13} lineHeight={20} color="var(--game-text-secondary)">
              ۲. در پیامی که نمایش داده میشه، گزینه Allow (اجازه دادن) رو انتخاب کن.
            </GameText>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
          <div style={{ flex: 1 }}>
            <GameButton text="بعداً" variant="glass" onClick={onDismiss} fullWidth />
          </div>
          <div style={{ flex: 1.5 }}>
            <GameButton
              text={isPermanentlyDenied ? 'تلاش مجدد' : 'اجازه دادن'}
              variant="primary"
              onClick={onGrant}
              fullWidth
            />
          </div>
        </div>
      </div>
    </GameModal>
  );
}

const cardStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  width: '100%',
  boxSizing: 'border-box' as const,
  gap: '6px',
  padding: '14px',
  borderRadius: '18px',
  background: 'var(--game-panel-raised)',
  border: '1px solid var(--game-stroke)',
};
