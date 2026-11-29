import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { GameText } from './GameText.js';

export interface GameStatPillProps {
  readonly text: string;
  readonly icon?: ReactNode;
  readonly accent?: string;
  readonly containerColor?: string;
  readonly borderColor?: string;
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function GameStatPill({
  text,
  icon,
  accent = 'var(--game-gold)',
  containerColor,
  borderColor,
  onClick,
  ariaLabel,
  className,
  style,
}: GameStatPillProps) {
  const resolvedBg = containerColor ?? 'var(--game-panel)';
  const resolvedBorder =
    borderColor ?? `color-mix(in srgb, ${accent} 45%, transparent)`;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={ariaLabel}
      className={clsx(
        'ai-glass-surface',
        onClick && 'ai-pressable ai-pressable-hover',
        className,
      )}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '44px',
        minWidth: '44px',
        padding: '8px 12px',
        borderRadius: '9999px',
        background: resolvedBg,
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: `1px solid ${resolvedBorder}`,
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        cursor: onClick ? 'pointer' : 'default',
        outline: 'none',
        gap: '5px',
        ...style,
      }}
    >
      {icon ? (
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '16px',
            height: '16px',
            color: accent,
            flexShrink: 0,
          }}
        >
          {icon}
        </span>
      ) : null}
      <GameText size={13} bold color={accent} maxLines={1}>
        {text}
      </GameText>
    </button>
  );
}
