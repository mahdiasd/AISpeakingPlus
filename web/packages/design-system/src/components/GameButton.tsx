import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { AppLoadingIndicator } from './AppLoadingIndicator.js';
import { GameText } from './GameText.js';

export type GameButtonStyle = 'primary' | 'gold' | 'violet' | 'ruby' | 'danger' | 'glass';

export interface GameButtonProps {
  readonly text: string;
  readonly onClick: () => void;
  readonly variant?: GameButtonStyle;
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly height?: number;
  readonly textSize?: number;
  readonly fullWidth?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly type?: 'button' | 'submit' | 'reset';
}

const STYLE_MAP: Record<
  GameButtonStyle,
  { background: string; color: string; border: string }
> = {
  primary: {
    background: 'linear-gradient(180deg, var(--game-blue) 0%, var(--game-blue-deep) 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.16)',
  },
  gold: {
    background: 'linear-gradient(180deg, #FFD60A 0%, #FFB800 100%)',
    color: '#1E1700',
    border: '1px solid rgba(255, 255, 255, 0.20)',
  },
  violet: {
    background: 'linear-gradient(180deg, #6366F1 0%, #4F46E5 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.16)',
  },
  ruby: {
    background: 'linear-gradient(180deg, #E11D48 0%, #BE123C 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.16)',
  },
  danger: {
    background: 'linear-gradient(180deg, #FF453A 0%, #D70015 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.16)',
  },
  glass: {
    background: 'var(--game-panel-raised)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-stroke-strong)',
  },
};

export function GameButton({
  text,
  onClick,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  height = 50,
  textSize = 15,
  fullWidth = false,
  className,
  style,
  type = 'button',
}: GameButtonProps) {
  const active = !disabled && !loading;
  const palette = STYLE_MAP[variant];

  return (
    <button
      type={type}
      disabled={!active}
      onClick={onClick}
      className={clsx('ai-pressable ai-pressable-hover', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        height: `${height}px`,
        width: fullWidth ? '100%' : undefined,
        padding: '0 16px',
        borderRadius: '16px',
        border: disabled ? '1px solid var(--game-stroke)' : palette.border,
        background: disabled ? 'var(--game-ink-soft)' : palette.background,
        color: disabled ? 'var(--game-text-muted)' : palette.color,
        cursor: active ? 'pointer' : 'default',
        opacity: disabled ? 0.72 : 1,
        outline: 'none',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {loading ? (
        <AppLoadingIndicator
          size={18}
          strokeWidth={2}
          color={palette.color}
          trackColor="rgba(255, 255, 255, 0.24)"
        />
      ) : icon ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '19px',
            height: '19px',
            flexShrink: 0,
          }}
        >
          {icon}
        </span>
      ) : null}
      <GameText
        size={textSize}
        bold
        color={disabled ? 'var(--game-text-muted)' : palette.color}
        maxLines={1}
      >
        {text}
      </GameText>
    </button>
  );
}
