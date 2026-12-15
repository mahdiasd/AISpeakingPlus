import { AppLoadingView } from './AppLoadingIndicator.js';
import { GameButton } from './GameButton.js';
import { GameText } from './GameText.js';

export interface ScreenLoadingStateProps {
  readonly message: string;
  readonly color?: string;
  readonly indicatorSize?: number;
  readonly className?: string;
}

export function ScreenLoadingState({
  message,
  color = 'var(--game-gold)',
  indicatorSize = 20,
  className,
}: ScreenLoadingStateProps) {
  return (
    <main
      dir="rtl"
      className={`flex min-h-dvh w-full items-center justify-center bg-[var(--game-ink)] p-8 ${className ?? ''}`}
    >
      <AppLoadingView
        text={message}
        color={color}
        indicatorSize={indicatorSize}
        textSize={15}
        style={{ padding: 0, gap: '16px' }}
      />
    </main>
  );
}

export interface ScreenErrorStateProps {
  readonly message: string;
  readonly retryLabel?: string;
  readonly onRetry: () => void;
  readonly className?: string;
}

export function ScreenErrorState({
  message,
  retryLabel = 'تلاش دوباره',
  onRetry,
  className,
}: ScreenErrorStateProps) {
  return (
    <main
      dir="rtl"
      className={`flex min-h-dvh w-full items-center justify-center bg-[var(--game-ink)] p-8 ${className ?? ''}`}
    >
      <div className="flex max-w-[340px] flex-col items-center gap-4">
        <GameText size={15} lineHeight={24} color="var(--game-text-secondary)" align="center">
          {message}
        </GameText>
        <GameButton text={retryLabel} onClick={onRetry} style={{ minWidth: '200px' }} />
      </div>
    </main>
  );
}
