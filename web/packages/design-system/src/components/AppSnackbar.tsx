import { GameText } from './GameText.js';
import { GlassPanel } from './GlassPanel.js';

export interface AppSnackbarProps {
  readonly message: string | null;
}

export function AppSnackbar({ message }: AppSnackbarProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      style={{ top: 'calc(70px + env(safe-area-inset-top, 0px))' }}
      className="fixed left-1/2 z-[900] max-w-[calc(100vw-32px)] -translate-x-1/2"
    >
      <GlassPanel
        variant="solid"
        borderRadius={18}
        borderColor="var(--game-sky)"
        style={{ padding: '12px 16px' }}
      >
        <GameText size={13} lineHeight={20}>
          {message}
        </GameText>
      </GlassPanel>
    </div>
  );
}
