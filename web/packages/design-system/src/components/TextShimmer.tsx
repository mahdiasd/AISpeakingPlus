import { memo, type CSSProperties, type ElementType } from 'react';
import { clsx } from 'clsx';

export type TextShimmerProps = {
  children: string;
  as?: ElementType;
  className?: string;
  /** Seconds for one sweep across the text. */
  duration?: number;
  dir?: 'ltr' | 'rtl' | 'auto';
};

/**
 * "Thinking" text with a light sweep. Pure CSS: a bright copy of the text is revealed through a
 * sliding window, animating only `transform` (see `.ai-text-shimmer` in tokens.css), with no
 * animation library and a static fallback under `prefers-reduced-motion`.
 */
function TextShimmerComponent({
  children,
  as: Component = 'span',
  className,
  duration = 2,
  dir,
}: TextShimmerProps) {
  return (
    <Component
      className={clsx('ai-text-shimmer', className)}
      dir={dir}
      style={{ '--shimmer-duration': `${duration}s` } as CSSProperties}
    >
      <span className="ai-text-shimmer__base">{children}</span>
      <span className="ai-text-shimmer__sweep" aria-hidden="true">
        {/* Text lives in a CSS `content: attr(data-text)` so it is not duplicated in the DOM. */}
        <span className="ai-text-shimmer__glint" data-text={children} />
      </span>
    </Component>
  );
}

export const TextShimmer = memo(TextShimmerComponent);
