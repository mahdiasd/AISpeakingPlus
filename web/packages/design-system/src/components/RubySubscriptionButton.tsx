import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { GemIcon } from '../icons/Icons.js';
import { GameText } from './GameText.js';

export interface RubySubscriptionButtonProps {
  readonly text?: string;
  readonly onClick: () => void;
  readonly icon?: ReactNode;
  readonly isSubscriber?: boolean;
  readonly height?: number;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function RubySubscriptionButton({
  text = 'پلاس شو ✨',
  onClick,
  icon,
  isSubscriber = false,
  height = 44,
  disabled = false,
  className,
  style,
}: RubySubscriptionButtonProps) {
  const containerBg = isSubscriber
    ? 'var(--ruby-sub-bg, rgba(99, 102, 241, 0.28))'
    : 'var(--ruby-free-bg, rgba(255, 214, 10, 0.22))';

  const borderColor = isSubscriber
    ? 'rgba(129, 140, 248, 0.65)'
    : 'rgba(245, 158, 11, 0.72)';

  const textColor = isSubscriber
    ? 'var(--ruby-sub-fg, #E0E7FF)'
    : 'var(--ruby-free-fg, #FFFBEB)';

  const iconColor = isSubscriber
    ? 'var(--ruby-sub-icon, #A5B4FC)'
    : 'var(--ruby-free-icon, #FFD60A)';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={clsx('ai-glass-surface ai-pressable ai-pressable-hover', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        height: `${height}px`,
        minWidth: '110px',
        padding: '0 14px',
        borderRadius: '22px',
        background: containerBg,
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: `1.5px solid ${borderColor}`,
        boxShadow: isSubscriber
          ? '0 6px 20px rgba(99, 102, 241, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.28)'
          : '0 6px 20px rgba(245, 158, 11, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        outline: 'none',
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '16px',
          height: '16px',
          color: iconColor,
          flexShrink: 0,
        }}
      >
        {icon ?? <GemIcon style={{ width: '16px', height: '16px' }} />}
      </span>
      <GameText size={13} bold color={textColor} maxLines={1}>
        {text}
      </GameText>
    </button>
  );
}
