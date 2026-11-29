import type { CSSProperties } from 'react';
import { clsx } from 'clsx';
import { ChevronRightIcon } from '../icons/Icons.js';

export interface AppBackButtonProps {
  readonly onClick: () => void;
  readonly ariaLabel?: string;
  readonly size?: number;
  readonly iconSize?: number;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/**
 * Reusable circular top-bar back button with right-pointing chevron (`>`) for RTL layouts.
 */
export function AppBackButton({
  onClick,
  ariaLabel = 'بازگشت',
  size = 38,
  iconSize = 16,
  className,
  style,
}: AppBackButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className={clsx('ai-pressable ai-pressable-hover', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: 'var(--topbar-btn-bg)',
        border: '1.5px solid var(--topbar-btn-border)',
        color: 'var(--topbar-btn-fg)',
        cursor: 'pointer',
        padding: 0,
        outline: 'none',
        flexShrink: 0,
        ...style,
      }}
    >
      <ChevronRightIcon style={{ width: `${iconSize}px`, height: `${iconSize}px` }} />
    </button>
  );
}
