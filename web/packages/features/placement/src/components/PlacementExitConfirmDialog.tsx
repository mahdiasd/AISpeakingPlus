import { GameButton, GameModal, GameText } from '@aispeaking/ui';

export interface PlacementExitConfirmDialogProps {
  readonly visible: boolean;
  readonly onConfirmExit: () => void;
  readonly onDismiss: () => void;
}

export function PlacementExitConfirmDialog({
  visible,
  onConfirmExit,
  onDismiss,
}: PlacementExitConfirmDialogProps) {
  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="خروج از آزمون تعیین سطح">
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <GameText size={17} bold align="center">
          از آزمون تعیین سطح خارج میشی؟
        </GameText>

        <GameText size={13} lineHeight={22} color="var(--game-text-secondary)" align="center">
          اگه الان خارج بشی، پاسخ‌هات ذخیره نمیشن و آزمون لغو میشه.
        </GameText>

        <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
          <div style={{ flex: 1 }}>
            <GameButton text="ادامه آزمون" fullWidth onClick={onDismiss} />
          </div>
          <div style={{ flex: 1 }}>
            <GameButton text="خروج" variant="glass" fullWidth onClick={onConfirmExit} />
          </div>
        </div>
      </div>
    </GameModal>
  );
}
