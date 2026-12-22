import React, { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  as?: 'div' | 'section' | 'article' | 'li';
}

let revealObserver: IntersectionObserver | null = null;
const listeners = new Map<Element, () => void>();
let fallbackAttached = false;
let rafId: number | null = null;

function flushVisible() {
  rafId = null;
  if (typeof window === 'undefined') return;
  const cutoff = window.innerHeight + 60;
  for (const [el, cb] of Array.from(listeners.entries())) {
    const rect = el.getBoundingClientRect();
    if (rect.top < cutoff) {
      cb();
      listeners.delete(el);
      revealObserver?.unobserve(el);
    }
  }
}

function scheduleFlush() {
  if (rafId !== null || typeof window === 'undefined') return;
  rafId = window.requestAnimationFrame(flushVisible);
}

function ensureFallbackListeners() {
  if (fallbackAttached || typeof window === 'undefined') return;
  fallbackAttached = true;
  window.addEventListener('scroll', scheduleFlush, { passive: true });
  window.addEventListener('resize', scheduleFlush, { passive: true });
  window.addEventListener('hashchange', scheduleFlush, { passive: true });
}

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 60) {
            const cb = listeners.get(entry.target);
            if (cb) {
              cb();
              listeners.delete(entry.target);
            }
            revealObserver?.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px 80px 0px',
      }
    );
    ensureFallbackListeners();
  }
  return revealObserver;
}

export const armScrollReveal = () => {
  if (typeof document !== 'undefined' && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal-ready');
  }
};

export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  as = 'div',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = getObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60) {
      setVisible(true);
      return;
    }

    setVisible(false);
    listeners.set(el, () => setVisible(true));
    observer.observe(el);

    return () => {
      listeners.delete(el);
      observer.unobserve(el);
    };
  }, []);

  const Tag = as;
  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-visible={visible ? 'true' : 'false'}
      style={delayMs > 0 ? ({ '--reveal-delay': `${delayMs}ms` } as React.CSSProperties) : undefined}
      className={`reveal-item ${className}`}
    >
      {children}
    </Tag>
  );
};
