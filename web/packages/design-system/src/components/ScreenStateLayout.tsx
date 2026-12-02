import { AppLoadingIndicator } from './AppLoadingIndicator.js';
import { GameButton } from './GameButton.js';
import { GameText } from './GameText.js';

export interface ScreenLoadingStateProps {
  readonly message: string;
  readonly className?: string;
}

export function ScreenLoadingState({ message, className }: ScreenLoadingStateProps) {
  return (
    <main
      dir="rtl"
      className={`flex min-h-dvh w-full items-center justify-center bg-[var(--game-ink)] p-8 ${className ?? ''}`}
    >
      <div className="flex flex-col items-center gap-4">
        <AppLoadingIndicator size={42} color="var(--game-gold)" />
        <GameText size={15} lineHeight={24} color="var(--game-text-secondary)" align="center">
          {message}
        </GameText>
      </div>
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
