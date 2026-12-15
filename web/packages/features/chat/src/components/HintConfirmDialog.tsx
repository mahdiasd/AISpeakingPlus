import { GameButton, GameModal, GameText, toFaDigits } from '@aispeaking/ui';
import { useIsDarkTheme } from '../theme.js';

export interface HintConfirmDialogProps {
  readonly visible: boolean;
  readonly hintsUsedCount: number;
  readonly onConfirm: () => void;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass hint confirmation modal, highlighting the star-penalty trade-off of
 * requesting a conversational hint.
 */
export function HintConfirmDialog({
  visible,
  hintsUsedCount,
  onConfirm,
  onDismiss,
}: HintConfirmDialogProps) {
  const isDark = useIsDarkTheme();

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="راهنمای مکالمه">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '22px',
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
          <GameText size={19} bold>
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
            <CloseGlyph />
          </button>
        </div>

        <GameText size={14} lineHeight={23} color="var(--game-text-secondary)">
          یه جمله آماده و کاربردی بهت پیشنهاد می‌دیم تا مکالمه رو راحت ادامه بدی و گیر نکنی.
        </GameText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            boxSizing: 'border-box',
            gap: '6px',
            padding: '16px',
            borderRadius: '18px',
            background: isDark ? 'rgba(245, 158, 11, 0.05)' : 'rgba(245, 158, 11, 0.06)',
            border: isDark
              ? '1px solid rgba(245, 158, 11, 0.34)'
              : '1px solid rgba(180, 83, 9, 0.28)',
          }}
        >
          <GameText size={13} bold color={isDark ? '#E89B6C' : '#B45309'}>
            یه نکته کوچیک
          </GameText>
          <GameText size={13} lineHeight={22}>
            هر بار گرفتن راهنما از ستاره‌های این مرحله کم می‌کنه. اگه ۳ تا ستاره کامل می‌خوای،
            سعی کن بدون راهنما و خطا صحبت کنی!
          </GameText>
          {hintsUsedCount > 0 ? (
            <GameText size={12} color={isDark ? '#64D2FF' : '#0369A1'}>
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
          style={{ borderRadius: '9999px', marginTop: '4px' }}
        />
      </div>
    </GameModal>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
