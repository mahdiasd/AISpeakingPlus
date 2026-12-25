import { memo, useEffect, useRef, type CSSProperties } from 'react';
import { clsx } from 'clsx';
import { createGrain, type GrainDot } from './noiseGrain.js';

export interface NoiseBgProps {
  readonly className?: string;
  readonly style?: CSSProperties;
}

const GRAIN_DENSITY = 1 / 180;
const MAX_DOTS = 2200;
const RESIZE_DEBOUNCE_MS = 150;

/**
 * Lightweight, theme-aware grain backdrop inspired by AI Canvas NoiseBg.
 * Draws a fixed (seeded) grain pattern once per settled resize / theme change (zero continuous rAF
 * loop, debounced resize, no reshuffling) for 60fps scrolling and zero idle battery drain.
 */
export const NoiseBg = memo(function NoiseBg({ className, style }: NoiseBgProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grainPool: GrainDot[] = [...createGrain(MAX_DOTS)];
    let lastWidth = 0;
    let lastHeight = 0;
    let lastDark: boolean | null = null;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!width || !height) return;
      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      if (width === lastWidth && height === lastHeight && isDark === lastDark) return;
      lastWidth = width;
      lastHeight = height;
      lastDark = isDark;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const dotRgb = isDark ? '255,255,255' : '15,23,42';
      const baseAlpha = isDark ? 0.14 : 0.11;
      const count = Math.min(Math.round(width * height * GRAIN_DENSITY), MAX_DOTS);

      for (let i = 0; i < count; i += 1) {
        const dot = grainPool[i];
        if (!dot) break;
        ctx.fillStyle = `rgba(${dotRgb},${(baseAlpha * dot.alphaFactor).toFixed(2)})`;
        ctx.fillRect(dot.x * width, dot.y * height, dot.size, dot.size);
      }
    };

    draw();

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = null;
        draw();
      }, RESIZE_DEBOUNCE_MS);
    };

    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      observer.disconnect();
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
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
});
