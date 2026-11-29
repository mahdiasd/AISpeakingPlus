import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { GameText } from './GameText.js';

export type GameChipAccent = 'blue' | 'sky' | 'gold' | 'coral';

export interface GameChipProps {
  readonly text: string;
  readonly onClick?: () => void;
  readonly icon?: ReactNode;
  readonly accent?: GameChipAccent;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

const ACCENT_MAP: Record<GameChipAccent, string> = {
  blue: 'var(--game-blue)',
  sky: 'var(--game-sky)',
  gold: 'var(--game-gold)',
  coral: 'var(--game-coral)',
};

export function GameChip({
  text,
  onClick,
  icon,
  accent = 'blue',
  disabled = false,
  className,
  style,
}: GameChipProps) {
  const accentColor = ACCENT_MAP[accent];

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={clsx('game-chip', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '9999px',
        border: `1px solid color-mix(in srgb, ${accentColor} 35%, transparent)`,
        background: `color-mix(in srgb, ${accentColor} 14%, transparent)`,
        color: accentColor,
        cursor: disabled || !onClick ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        fontFamily: 'var(--font-sans)',
        WebkitTapHighlightColor: 'transparent',
        transition: 'transform 120ms ease, opacity 120ms ease',
        ...style,
      }}
    >
      {icon ? (
        <span
          aria-hidden="true"
          style={{ display: 'inline-flex', width: '14px', height: '14px' }}
        >
          {icon}
        </span>
      ) : null}
      <GameText size={12} bold color={accentColor}>
        {text}
      </GameText>
    </button>
  );
}
