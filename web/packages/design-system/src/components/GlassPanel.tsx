import type { CSSProperties, ReactNode } from 'react';
import { clsx } from 'clsx';

export type GlassPanelVariant = 'panel' | 'solid' | 'raised';

export interface GlassPanelProps {
  readonly children: ReactNode;
  readonly variant?: GlassPanelVariant;
  readonly borderRadius?: number;
  readonly borderColor?: string;
  readonly backgroundColor?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

const VARIANT_BG: Record<GlassPanelVariant, string> = {
  panel: 'var(--game-panel)',
  solid: 'var(--game-panel-solid)',
  raised: 'var(--game-panel-raised)',
};

export function GlassPanel({
  children,
  variant = 'panel',
  borderRadius = 22,
  borderColor = 'var(--game-stroke)',
  backgroundColor,
  className,
  style,
}: GlassPanelProps) {
  return (
    <div
      className={clsx('ai-glass-surface', className)}
      style={{
        background: backgroundColor ?? VARIANT_BG[variant],
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        border: `1px solid ${borderColor}`,
        borderRadius: `${borderRadius}px`,
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
