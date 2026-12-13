import type { ReactNode } from 'react';

export type ProfileCardTone = 'neutral' | 'azure' | 'amber';

export interface ProfileCardProps {
  readonly children: ReactNode;
  readonly tone?: ProfileCardTone;
  /** Lays children out horizontally (icon + text rows). */
  readonly row?: boolean;
  /** Renders a full-width `<button>`; otherwise a static `<section>`. */
  readonly onClick?: () => void;
  readonly 'aria-label'?: string;
}

/**
 * Glass surface shared by all Profile sections. Pure CSS (see `ProfileScreen.css`): no
 * backdrop-filter layers — the backdrop is static, so blurring it would only cost GPU time.
 */
export function ProfileCard({
  children,
  tone = 'neutral',
  row = false,
  onClick,
  'aria-label': ariaLabel,
}: ProfileCardProps) {
  const className = [
    'pf-card',
    tone !== 'neutral' ? `pf-card--${tone}` : '',
    row ? 'pf-card--row' : '',
    onClick ? 'pf-pressable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </button>
    );
  }
  return (
    <section className={className} aria-label={ariaLabel}>
      {children}
    </section>
  );
}
