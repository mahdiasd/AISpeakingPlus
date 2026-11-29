import { useEffect, type ReactNode } from 'react';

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
      style={{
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
}
