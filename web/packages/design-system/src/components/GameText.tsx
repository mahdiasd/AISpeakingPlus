import type { CSSProperties, ReactNode } from 'react';

export interface GameTextProps {
  readonly children: ReactNode;
  readonly size?: number;
  readonly bold?: boolean;
  readonly color?: string;
  readonly align?: 'start' | 'center' | 'end' | 'justify';
  readonly lineHeight?: number;
  readonly maxLines?: number;
  readonly latin?: boolean;
  readonly dir?: 'rtl' | 'ltr' | 'auto';
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function GameText({
  children,
  size = 14,
  bold = false,
  color = 'var(--game-text-primary)',
  align,
  lineHeight,
  maxLines,
  latin = false,
  dir,
  className,
  style,
}: GameTextProps) {
  const resolvedDir = dir ?? (latin ? 'ltr' : undefined);
  const computedStyle: CSSProperties = {
    fontFamily: latin ? 'var(--font-latin)' : 'var(--font-persian)',
    fontSize: `${size}px`,
    fontWeight: bold ? 700 : 400,
    color,
    textAlign: align,
    lineHeight: lineHeight !== undefined ? `${lineHeight}px` : `${Math.round(size * 1.5)}px`,
    letterSpacing: latin ? undefined : 0,
    unicodeBidi: latin ? 'isolate' : undefined,
    margin: 0,
    ...(maxLines === 1
      ? {
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }
      : maxLines !== undefined && maxLines > 1
        ? {
            display: '-webkit-box',
            WebkitLineClamp: maxLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }
        : {}),
    ...style,
  };

  return (
    <span dir={resolvedDir} className={className} style={computedStyle}>
      {children}
    </span>
  );
}
