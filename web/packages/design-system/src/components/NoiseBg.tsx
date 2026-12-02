import { useEffect, useRef, type CSSProperties } from 'react';
import { clsx } from 'clsx';

export interface NoiseBgProps {
  readonly className?: string;
  readonly style?: CSSProperties;
}

const GRAIN_DENSITY = 1 / 180;
const MAX_DOTS = 2200;

/**
 * Lightweight, theme-aware grain backdrop inspired by AI Canvas NoiseBg.
 * Draws scattered grain dots once per resize/theme change (zero continuous rAF loop)
 * for 60fps scrolling and zero idle battery drain.
 */
export function NoiseBg({ className, style }: NoiseBgProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!width || !height) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      const dotRgb = isDark ? '255,255,255' : '15,23,42';
      const baseAlpha = isDark ? 0.14 : 0.11;
      const count = Math.min(Math.round(width * height * GRAIN_DENSITY), MAX_DOTS);

      for (let i = 0; i < count; i += 1) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const alpha = baseAlpha * (0.45 + Math.random() * 0.75);
        const size = 0.75 + Math.random() * 0.65;
        ctx.fillStyle = `rgba(${dotRgb},${alpha.toFixed(2)})`;
        ctx.fillRect(x, y, size, size);
      }
    };

    draw();

    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', draw, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', draw);
    };
  }, []);

  return (
    <div
      className={clsx('ai-noise-bg', className)}
      style={style}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="ai-noise-bg-canvas" />
      <div className="ai-noise-bg-vignette" />
    </div>
  );
}
