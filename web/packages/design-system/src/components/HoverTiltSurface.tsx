import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';

export interface HoverTiltSurfaceProps {
  readonly children: ReactNode;
  readonly tiltDeg?: number;
  readonly hoverScale?: number;
  readonly glareRadius?: number;
  readonly borderRadius?: string;
  readonly className?: string;
}

/**
 * Interactive 3D tilt + pointer glare wrapper for desktop fine-pointer devices.
 * Respects `prefers-reduced-motion` and throttles updates with `requestAnimationFrame`.
 */
export function HoverTiltSurface({
  children,
  tiltDeg = 9,
  hoverScale = 1,
  glareRadius = 220,
  borderRadius = '26px',
  className,
}: HoverTiltSurfaceProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const canTiltRef = useRef(false);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      canTiltRef.current = hoverQuery.matches && !motionQuery.matches;
    };
    update();
    hoverQuery.addEventListener('change', update);
    motionQuery.addEventListener('change', update);
    return () => {
      hoverQuery.removeEventListener('change', update);
      motionQuery.removeEventListener('change', update);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerEnter = () => {
    const el = cardRef.current;
    if (!el || !canTiltRef.current) return;
    rectRef.current = el.getBoundingClientRect();
    el.style.willChange = 'transform';
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !canTiltRef.current) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    if (rect.width === 0 || rect.height === 0) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const rotateY = (nx - 0.5) * tiltDeg;
      const rotateX = (0.5 - ny) * tiltDeg;
      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(${hoverScale})`;
      if (glareRef.current) {
        glareRef.current.style.opacity = '1';
        glareRef.current.style.background = `radial-gradient(${glareRadius}px circle at ${(nx * 100).toFixed(1)}% ${(ny * 100).toFixed(1)}%, var(--home-glass-glare, rgba(255, 255, 255, 0.2)), transparent 70%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rectRef.current = null;
    const el = cardRef.current;
    if (el) {
      el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
      el.style.willChange = 'auto';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ borderRadius, overflow: 'hidden', transition: 'transform 240ms var(--ease-out)' }}
      className={`relative motion-reduce:transition-none ${className ?? ''}`}
    >
      {children}
      <div
        ref={glareRef}
        style={{ borderRadius }}
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
        aria-hidden="true"
      />
    </div>
  );
}
