import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import './SpecularButton.css';

export interface SpecularButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  readonly children: ReactNode;
  readonly size?: 'md' | 'lg';
  readonly radius?: number;
  readonly tint?: string;
  readonly tintOpacity?: number;
  readonly textColor?: string;
  readonly lineColor?: string;
  readonly baseColor?: string;
  readonly intensity?: number;
  readonly idleIntensity?: number;
  readonly shineSize?: number;
  readonly shineFade?: number;
  readonly thickness?: number;
  readonly glow?: number;
  readonly followMouse?: boolean;
  readonly proximity?: number;
  readonly fullWidth?: boolean;
}

/**
 * Specular highlight button that tracks pointer position via CSS custom properties
 * and requestAnimationFrame to avoid React re-renders during pointer movement.
 */
export function SpecularButton({
  children,
  size = 'lg',
  radius = 18,
  tint = '#ffffff',
  tintOpacity = 0.04,
  textColor = '#f5f5f5',
  lineColor = '#ffffff',
  baseColor = '#525252',
  intensity = 1,
  idleIntensity = 0.35,
  shineSize = 10,
  shineFade = 34,
  thickness = 1.2,
  glow = 1,
  followMouse = true,
  proximity = 250,
  fullWidth = false,
  className = '',
  style,
  type = 'button',
  ...rest
}: SpecularButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = btnRef.current;
    if (!el || !followMouse || typeof window === 'undefined') return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (prefersReducedMotion || !hasFinePointer) return;

    let rafId = 0;
    let pendingX = 50;
    let pendingY = 50;
    let pendingActive = 0;

    const flush = () => {
      rafId = 0;
      el.style.setProperty('--spec-x', `${pendingX}%`);
      el.style.setProperty('--spec-y', `${pendingY}%`);
      el.style.setProperty('--spec-active', String(pendingActive));
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);

      if (dist <= proximity + Math.max(rect.width, rect.height) / 2) {
        pendingX = ((e.clientX - rect.left) / rect.width) * 100;
        pendingY = ((e.clientY - rect.top) / rect.height) * 100;
        pendingActive = Math.max(0, Math.min(1, 1 - dist / (proximity + rect.width / 2)));
      } else {
        pendingActive = 0;
      }

      if (rafId === 0) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [followMouse, proximity]);

  const cssVars = {
    '--spec-radius': `${radius}px`,
    '--spec-tint': tint,
    '--spec-tint-opacity': String(tintOpacity),
    '--spec-text': textColor,
    '--spec-line': lineColor,
    '--spec-base': baseColor,
    '--spec-intensity': String(intensity),
    '--spec-idle': String(idleIntensity),
    '--spec-shine-size': `${shineSize}%`,
    '--spec-shine-fade': `${shineFade}%`,
    '--spec-thickness': `${thickness}px`,
    '--spec-glow': String(glow),
    ...style,
  } as React.CSSProperties;

  return (
    <button
      ref={btnRef}
      type={type}
      className={`specular-btn specular-btn--${size}${fullWidth ? ' specular-btn--full' : ''} ${className}`.trim()}
      style={cssVars}
      {...rest}
    >
      <span className="specular-btn__border" aria-hidden="true" />
      <span className="specular-btn__tint" aria-hidden="true" />
      <span className="specular-btn__label">{children}</span>
    </button>
  );
}
