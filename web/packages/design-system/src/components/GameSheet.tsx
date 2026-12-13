import { useRef, type ReactNode } from 'react';
import { useDialogA11y } from '../hooks/useDialogA11y.js';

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
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y({ visible, containerRef: dialogRef, onDismiss, dismissible: dismissOnScrimClick });

  if (!visible) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      tabIndex={-1}
      dir="rtl"
      className="ai-sheet-overlay"
      style={{ outline: 'none' }}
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
