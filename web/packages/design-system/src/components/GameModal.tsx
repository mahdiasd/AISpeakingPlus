import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialogA11y } from '../hooks/useDialogA11y.js';

export interface GameModalProps {
  readonly visible: boolean;
  readonly onDismiss: () => void;
  readonly dismissOnScrimClick?: boolean;
  readonly ariaLabel?: string;
  readonly children: ReactNode;
}

export function GameModal({
  visible,
  onDismiss,
  dismissOnScrimClick = true,
  ariaLabel,
  children,
}: GameModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y({ visible, containerRef: dialogRef, onDismiss, dismissible: dismissOnScrimClick });

  if (!visible) return null;

  const modalContent = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      tabIndex={-1}
      dir="rtl"
      style={{
        outline: 'none',
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 20px',
      }}
    >
      <div
        aria-label="بستن کادر"
        className="ai-modal-backdrop"
        onClick={dismissOnScrimClick ? onDismiss : undefined}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'var(--game-modal-scrim)',
        }}
      />
      <div
        className="ai-modal-card ai-glass-surface"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '390px',
          maxHeight: 'min(660px, calc(100dvh - 48px))',
          overflowY: 'auto',
          borderRadius: '26px',
          background: 'var(--game-panel-solid)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          border: '1px solid var(--game-stroke-strong)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
        }}
      >
        {children}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
