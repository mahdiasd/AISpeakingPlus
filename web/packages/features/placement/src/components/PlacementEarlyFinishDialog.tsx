import { AlertCircleIcon, GameButton, GameModal, GameText } from '@aispeaking/ui';

export interface PlacementEarlyFinishDialogProps {
  readonly visible: boolean;
  readonly onConfirmFinish: () => void;
  readonly onDismiss: () => void;
}

export function PlacementEarlyFinishDialog({
  visible,
  onConfirmFinish,
  onDismiss,
}: PlacementEarlyFinishDialogProps) {
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="اتمام آزمون تعیین سطح">
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '54px',
            height: '54px',
            borderRadius: '9999px',
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f59e0b',
          }}
          aria-hidden="true"
        >
          <AlertCircleIcon style={{ width: '28px', height: '28px' }} />
        </div>

        <GameText size={18} bold align="center">
          اتمام آزمون تعیین سطح
        </GameText>

        <GameText size={13.5} lineHeight={23} color="var(--game-text-secondary)" align="center">
          از اینجا به بعد اگر نمی‌تونی به سوالات پاسخ بدی، با زدن این دکمه تمامی سوالات بعدی بدون
          نمره ثبت میشه و سطح زبانت بر اساس پاسخ‌هایی که تا به اینجا دادی محاسبه خواهد شد.
        </GameText>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
          <GameButton text="ثبت و محاسبه نتیجه آزمون" fullWidth onClick={onConfirmFinish} />
          <GameButton text="ادامه آزمون" variant="glass" fullWidth onClick={onDismiss} />
        </div>
      </div>
    </GameModal>
  );
}
