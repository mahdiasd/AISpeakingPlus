import { CloseIcon, GameButton, GameSheet, GameText, toFaDigits } from '@aispeaking/ui';
import { useIsDarkTheme } from '../theme.js';

export interface HintConfirmDialogProps {
  readonly visible: boolean;
  readonly hintsUsedCount: number;
  readonly onConfirm: () => void;
  readonly onDismiss: () => void;
}

/**
 * Leitner-style bottom sheet (mobile) / centered dialog (desktop) for confirming a
 * conversational hint and showing the star-penalty trade-off.
 */
export function HintConfirmDialog({
  visible,
  hintsUsedCount,
  onConfirm,
  onDismiss,
}: HintConfirmDialogProps) {
  const isDark = useIsDarkTheme();

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="راهنمای مکالمه">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '12px 20px 22px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <GameText size={17} bold color="var(--game-text-primary)">
            راهنما می‌خوای؟
          </GameText>
          <button
            type="button"
            aria-label="بستن"
            onClick={onDismiss}
            className="ai-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '9999px',
              border: '1px solid var(--game-stroke)',
              background: 'var(--game-surface-item-bg)',
              color: 'var(--game-text-secondary)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <CloseIcon style={{ width: '15px', height: '15px' }} />
          </button>
        </div>

        <GameText size={13.5} lineHeight={22} color="var(--game-text-secondary)">
          یه جمله آماده بهت پیشنهاد می‌دیم تا مکالمه رو راحت ادامه بدی.
        </GameText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            boxSizing: 'border-box',
            gap: '6px',
            padding: '14px 16px',
            borderRadius: '18px',
            background: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          <GameText size={13} bold color={isDark ? '#E89B6C' : '#B45309'}>
            یه نکته کوچیک
          </GameText>
          <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
            گرفتن راهنما از ستاره‌های این مرحله کم می‌کنه.
          </GameText>
          {hintsUsedCount > 0 ? (
            <GameText size={12} color="var(--game-sky)">
              تا الان {toFaDigits(hintsUsedCount)} بار از راهنما استفاده کردی.
            </GameText>
          ) : null}
        </div>

        <GameButton
          text="آره، راهنمایی کن"
          variant="primary"
          onClick={onConfirm}
          fullWidth
          height={48}
          style={{ borderRadius: '9999px', marginTop: '2px' }}
        />
      </div>
    </GameSheet>
  );
}
