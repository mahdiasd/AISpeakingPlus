import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { GameText } from './GameText.js';

export type GameChipAccent = 'blue' | 'sky' | 'gold' | 'coral' | 'violet' | 'secondary';

export interface GameChipProps {
  readonly text: string;
  readonly onClick?: () => void;
  readonly icon?: ReactNode;
  readonly accent?: GameChipAccent;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

const ACCENT_MAP: Record<GameChipAccent, string> = {
  blue: 'var(--game-blue)',
  sky: 'var(--game-sky)',
  gold: 'var(--game-gold)',
  coral: 'var(--game-coral)',
  violet: 'var(--game-violet)',
  secondary: 'var(--game-text-secondary)',
};

export function GameChip({
  text,
  onClick,
  icon,
  accent = 'blue',
  active = true,
  disabled = false,
  className,
  style,
}: GameChipProps) {
  const accentColor = ACCENT_MAP[accent];
  const isInteractive = Boolean(onClick) && !disabled;

  const background = active
    ? `color-mix(in srgb, ${accentColor} 16%, transparent)`
    : 'var(--game-panel-raised)';
  const borderColor = active
    ? `color-mix(in srgb, ${accentColor} 55%, transparent)`
    : 'var(--game-stroke)';
  const iconColor = active
    ? accentColor
    : accent === 'secondary'
      ? 'var(--game-text-primary)'
      : accentColor;
  const textColor = active ? accentColor : 'var(--game-text-primary)';

  const sharedStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '9999px',
    border: `1px solid ${borderColor}`,
    background,
    color: textColor,
    cursor: isInteractive ? 'pointer' : 'default',
    opacity: disabled ? 0.55 : 1,
    fontFamily: 'var(--font-persian)',
    WebkitTapHighlightColor: 'transparent',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    flexShrink: 0,
    ...style,
  };

  const content = (
    <>
      {icon ? (
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '14px',
            height: '14px',
            color: iconColor,
            flexShrink: 0,
          }}
        >
          {icon}
        </span>
      ) : null}
      <GameText size={12} bold color={textColor} maxLines={1}>
        {text}
      </GameText>
    </>
  );

  if (!onClick) {
    return (
      <span className={clsx('game-chip', className)} style={sharedStyle}>
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={clsx('game-chip', isInteractive && 'ai-pressable ai-pressable-hover', className)}
      style={sharedStyle}
    >
      {content}
    </button>
  );
}
