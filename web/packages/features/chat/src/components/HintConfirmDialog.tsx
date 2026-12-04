import { GameButton, GameModal, GameText, LampIcon, toFaDigits } from '@aispeaking/ui';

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
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="راهنمای مکالمه">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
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
            color: '#FFD60A',
            background: 'color-mix(in srgb, #FFD60A 16%, transparent)',
            border: '1.5px solid color-mix(in srgb, #FFD60A 65%, transparent)',
          }}
        >
          <LampIcon style={{ width: '34px', height: '34px' }} />
        </span>

        <GameText size={20} bold align="center">
          راهنما می‌خوای؟
        </GameText>
        <GameText size={14} lineHeight={22} align="center" color="var(--game-text-secondary)">
          یه جمله آماده و کاربردی بهت پیشنهاد می‌دیم تا مکالمه رو راحت ادامه بدی و گیر نکنی.
        </GameText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            boxSizing: 'border-box',
            gap: '5px',
            padding: '14px',
            borderRadius: '18px',
            background: 'color-mix(in srgb, #FFD60A 8%, transparent)',
            border: '1px solid color-mix(in srgb, #FFD60A 35%, transparent)',
          }}
        >
          <GameText size={13} bold color="#B45309">
            یه نکته کوچیک
          </GameText>
          <GameText size={13} lineHeight={21} align="justify">
            هر بار گرفتن راهنما از ستاره‌های این مرحله کم می‌کنه. اگه ۳ تا ستاره کامل می‌خوای،
            سعی کن بدون راهنما و خطا صحبت کنی!
          </GameText>
          {hintsUsedCount > 0 ? (
            <GameText size={12} color="#64D2FF">
              تا الان {toFaDigits(hintsUsedCount)} بار از راهنما استفاده کردی.
            </GameText>
          ) : null}
        </div>

        <GameButton text="آره، راهنمایی کن" variant="gold" onClick={onConfirm} fullWidth height={48} />
        <GameButton text="نه، خودم می‌تونم" variant="glass" onClick={onDismiss} fullWidth height={44} textSize={14} />
      </div>
    </GameModal>
  );
}
