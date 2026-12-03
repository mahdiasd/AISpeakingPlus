import type { CSSProperties, ReactNode } from 'react';

export interface ProfileIconBadgeProps {
  /** Accent CSS color driving the tinted background, border and icon color. */
  readonly accent: string;
  /** Square badge size in px. */
  readonly size?: number;
  /** Corner radius in px. */
  readonly radius?: number;
  /** `color-mix` background tint percentage. */
  readonly backgroundMix?: number;
  /** `color-mix` border tint percentage. */
  readonly borderMix?: number;
  readonly children: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/**
 * Rounded tinted glass icon container shared across the Profile cards
 * (`color-mix` background + hairline border + accent-tinted icon).
 */
export function ProfileIconBadge({
  accent,
  size = 38,
  radius = 12,
  backgroundMix = 15,
  borderMix = 32,
  children,
  className,
  style,
}: ProfileIconBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${radius}px`,
        background: `color-mix(in srgb, ${accent} ${backgroundMix}%, transparent)`,
        border: `1px solid color-mix(in srgb, ${accent} ${borderMix}%, transparent)`,
        color: accent,
        flexShrink: 0,
        ...style,
      }}
    >
      {children}
    </span>
  );
}
