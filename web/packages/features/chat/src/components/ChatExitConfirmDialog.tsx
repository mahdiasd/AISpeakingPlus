import { AlertCircleIcon, ExitIcon, GameButton, GameModal, GameText, StarIcon } from '@aispeaking/ui';

export interface ChatExitConfirmDialogProps {
  readonly visible: boolean;
  readonly isFinishAction: boolean;
  readonly turnsCount: number;
  readonly onConfirmFinish: () => void;
  readonly onConfirmExit: () => void;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass exit / finish confirmation modal with turn-aware options so the
 * learner is never abruptly exited from a conversation.
 */
export function ChatExitConfirmDialog({
  visible,
  isFinishAction,
  turnsCount,
  onConfirmFinish,
  onConfirmExit,
  onDismiss,
}: ChatExitConfirmDialogProps) {
  const hasTurns = turnsCount > 0;

  const accent = isFinishAction && hasTurns ? '#FFD60A' : hasTurns ? '#FF453A' : '#0A84FF';
  const title = isFinishAction && hasTurns ? 'پایان گفتگو' : hasTurns ? 'خروج از گفتگو' : 'خروج از مرحله';
  const description =
    isFinishAction && hasTurns
      ? 'مطمئنی می‌خوای گفتگو رو تموم کنی؟ با تایید تو، عملکردت رو دقیق بررسی می‌کنیم و کارنامه مرحله رو بهت نشون می‌دیم.'
      : hasTurns
        ? 'اگه الان خارج بشی، پیام‌ها و پیشرفتت توی این مرحله ذخیره نمیشن. می‌خوای نتیجه ثبت و ارزیابی بشه یا بدون ذخیره بری بیرون؟'
        : 'هنوز پیامی نفرستادی! می‌خوای از این مرحله خارج بشی؟';

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel={title}>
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
            width: '64px',
            height: '64px',
            borderRadius: '9999px',
            color: accent,
            background: `color-mix(in srgb, ${accent} 16%, transparent)`,
            border: `1.5px solid color-mix(in srgb, ${accent} 65%, transparent)`,
          }}
        >
          {isFinishAction && hasTurns ? (
            <StarIcon style={{ width: '32px', height: '32px' }} />
          ) : hasTurns ? (
            <AlertCircleIcon style={{ width: '32px', height: '32px' }} />
          ) : (
            <ExitIcon style={{ width: '32px', height: '32px' }} />
          )}
        </span>

        <GameText size={20} bold align="center">
          {title}
        </GameText>
        <GameText size={14} lineHeight={22} align="center" color="var(--game-text-secondary)">
          {description}
        </GameText>

        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '10px', marginTop: '4px' }}>
          {isFinishAction && hasTurns ? (
            <>
              <GameButton text="پایان و ارزیابی مرحله" variant="gold" onClick={onConfirmFinish} fullWidth height={46} textSize={14} />
              <GameButton text="ادامه گفتگو" variant="glass" onClick={onDismiss} fullWidth height={44} textSize={13} />
            </>
          ) : hasTurns ? (
            <>
              <GameButton text="پایان و ثبت امتیاز" variant="gold" onClick={onConfirmFinish} fullWidth height={46} textSize={14} />
              <GameButton text="خروج بدون ذخیره" variant="danger" onClick={onConfirmExit} fullWidth height={44} textSize={13} />
              <GameButton text="ادامه گفتگو" variant="glass" onClick={onDismiss} fullWidth height={42} textSize={13} />
            </>
          ) : (
            <>
              <GameButton text="خروج از مرحله" variant="danger" onClick={onConfirmExit} fullWidth height={46} textSize={14} />
              <GameButton text="ادامه گفتگو" variant="primary" onClick={onDismiss} fullWidth height={44} textSize={13} />
            </>
          )}
        </div>
      </div>
    </GameModal>
  );
}
