import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';
import { HoverTiltSurface } from './HoverTiltSurface.js';

export type GlassCardTone = 'blue' | 'gold' | 'violet' | 'ruby' | 'sky' | 'slate' | 'peach' | 'emerald';

export interface GlassCardProps {
  readonly children: ReactNode;
  readonly tone?: GlassCardTone;
  readonly borderRadius?: number;
  readonly interactive?: boolean;
  readonly tilt?: boolean;
  readonly tiltDeg?: number;
  readonly glareRadius?: number;
  readonly onClick?: () => void;
  readonly as?: 'div' | 'section' | 'article';
  readonly className?: string;
  readonly contentClassName?: string;
  readonly style?: CSSProperties;
  readonly 'aria-label'?: string;
}

/**
 * Reusable 60fps-optimized frosted glass card with subtle ambient radial glow,
 * top specular hairline, tone-based accent border, and optional desktop 3D tilt.
 */
export function GlassCard({
  children,
  tone = 'blue',
  borderRadius = 24,
  interactive = false,
  tilt = false,
  tiltDeg = 6,
  glareRadius = 240,
  onClick,
  as = 'div',
  className,
  contentClassName,
  style,
  'aria-label': ariaLabel,
}: GlassCardProps) {
  const isInteractive = interactive || onClick !== undefined;
  const radiusValue = `${borderRadius}px`;

  const cardClasses = clsx(
    'ai-glass-card',
    'ai-glass-surface',
    `ai-glass-card--${tone}`,
    isInteractive && 'ai-glass-card--interactive',
    className,
  );

  const cardStyle: CSSProperties = {
    borderRadius: radiusValue,
    ...style,
  };

  const inner = (
    <>
      <div className="ai-glass-card-glow" aria-hidden="true" />
      <div className="ai-glass-card-specular" aria-hidden="true" />
      <div className={clsx('ai-glass-card-content', contentClassName)}>{children}</div>
    </>
  );

  const element =
    onClick !== undefined ? (
      <button
        type="button"
        onClick={onClick}
        className={cardClasses}
        style={cardStyle}
        aria-label={ariaLabel}
      >
        {inner}
      </button>
    ) : as === 'section' ? (
      <section className={cardClasses} style={cardStyle} aria-label={ariaLabel}>
        {inner}
      </section>
    ) : as === 'article' ? (
      <article className={cardClasses} style={cardStyle} aria-label={ariaLabel}>
        {inner}
      </article>
    ) : (
      <div className={cardClasses} style={cardStyle} aria-label={ariaLabel}>
        {inner}
      </div>
    );

  if (!tilt) {
    return element;
  }

  return (
    <HoverTiltSurface
      tiltDeg={tiltDeg}
      hoverScale={1}
      glareRadius={glareRadius}
      borderRadius={radiusValue}
    >
      {element}
    </HoverTiltSurface>
  );
}

export interface GlassCardCtaProps {
  readonly label: string;
  readonly tone?: GlassCardTone;
  readonly icon?: ReactNode;
  readonly trailingIcon?: ReactNode;
  readonly className?: string;
}

/**
 * Tinted glass pill CTA badge/button designed to sit inside a GlassCard.
 */
export function GlassCardCta({
  label,
  tone = 'blue',
  icon,
  trailingIcon,
  className,
}: GlassCardCtaProps) {
  return (
    <span className={clsx('ai-glass-cta', `ai-glass-cta--${tone}`, className)}>
      {icon}
      <span>{label}</span>
      {trailingIcon}
    </span>
  );
}
