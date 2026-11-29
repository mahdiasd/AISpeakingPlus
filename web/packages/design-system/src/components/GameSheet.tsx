import { useEffect, type ReactNode } from 'react';

export interface GameSheetProps {
  readonly visible: boolean;
  readonly onDismiss: () => void;
  readonly dismissOnScrimClick?: boolean;
  readonly ariaLabel?: string;
  readonly children: ReactNode;
}

export function GameSheet({
  visible,
  onDismiss,
  dismissOnScrimClick = true,
  ariaLabel,
  children,
}: GameSheetProps) {
  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissOnScrimClick) {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, dismissOnScrimClick, onDismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      dir="rtl"
      className="ai-sheet-overlay"
    >
      <div
        aria-label="بستن برگ"
        className="ai-modal-backdrop"
        onClick={dismissOnScrimClick ? onDismiss : undefined}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'var(--game-modal-scrim)',
        }}
      />
      <div
        className="ai-sheet-card ai-glass-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ai-sheet-handle" aria-hidden="true" />
        <div className="ai-sheet-body">{children}</div>
      </div>
    </div>
  );
}
