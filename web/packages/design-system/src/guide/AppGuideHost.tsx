import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppGuideCard } from './AppGuideCard.js';
import type { GuideStep } from './types.js';

interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface SizeBox {
  readonly width: number;
  readonly height: number;
}

export interface AppGuideHostProps {
  readonly visible: boolean;
  readonly steps: readonly GuideStep[];
  readonly stepIndex: number;
  readonly onNext: () => void;
  readonly onPrevious?: () => void;
  readonly onSkip: () => void;
}

function sameSize(a: SizeBox, b: SizeBox): boolean {
  return a.width === b.width && a.height === b.height;
}

function sameRect(a: RectBox | null, b: RectBox | null): boolean {
  if (a === null || b === null) return a === b;
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

const TARGET_PADDING = 6;
const SCREEN_MARGIN = 16;
const CONNECTOR_GAP = 28;

/**
 * Full-screen spotlight tour host with rounded cutout, glowing accent rim,
 * and curved dashed SVG connector pointing to `[data-guide-target="<key>"]`.
 */
export function AppGuideHost({
  visible,
  steps,
  stepIndex,
  onNext,
  onPrevious,
  onSkip,
}: AppGuideHostProps) {
  const currentStep = visible ? steps[stepIndex] : undefined;
  const cardRef = useRef<HTMLDivElement>(null);

  const [viewport, setViewport] = useState<SizeBox>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  }));
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [cardSize, setCardSize] = useState<SizeBox>({ width: 290, height: 150 });

  const measureTarget = useCallback(() => {
    if (!visible || !currentStep || typeof document === 'undefined') {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(`[data-guide-target="${currentStep.key}"]`);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      setTargetRect(null);
      return;
    }
    const next: RectBox = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    setTargetRect((prev) => (sameRect(prev, next) ? prev : next));
  }, [visible, currentStep]);

  useLayoutEffect(() => {
    if (!visible) return;
    const next: SizeBox = { width: window.innerWidth, height: window.innerHeight };
    setViewport((prev) => (sameSize(prev, next) ? prev : next));
    measureTarget();
  }, [visible, stepIndex, measureTarget]);

  useEffect(() => {
    if (!visible || !currentStep) return;

    // Coalesce bursts (capture-phase scroll fires for every scrollable ancestor) into one measure per
    // frame; state setters bail out when the geometry did not change.
    let frame = 0;
    const applyUpdate = () => {
      frame = 0;
      const next: SizeBox = { width: window.innerWidth, height: window.innerHeight };
      setViewport((prev) => (sameSize(prev, next) ? prev : next));
      measureTarget();
    };
    const handleUpdate = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(applyUpdate);
    };

    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('transitionend', handleUpdate, true);
    window.addEventListener('animationend', handleUpdate, true);

    const el = document.querySelector(`[data-guide-target="${currentStep.key}"]`);
    let ro: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleUpdate);
      ro.observe(el);
    }

    // Track CSS transform transitions (e.g., dock slide-in) for the first ~420ms so the
    // spotlight cutout and connector stay locked onto the moving target until it settles.
    let settleFrame = 0;
    const settleStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const trackSettle = () => {
      applyUpdate();
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - settleStart < 420) {
        settleFrame = requestAnimationFrame(trackSettle);
      }
    };
    settleFrame = requestAnimationFrame(trackSettle);

    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('transitionend', handleUpdate, true);
      window.removeEventListener('animationend', handleUpdate, true);
      if (frame !== 0) cancelAnimationFrame(frame);
      if (settleFrame !== 0) cancelAnimationFrame(settleFrame);
      ro?.disconnect();
    };
  }, [visible, currentStep, measureTarget]);

  useEffect(() => {
    const cardEl = cardRef.current;
    if (!visible || !cardEl || typeof ResizeObserver === 'undefined') return;
    const updateCardSize = () => {
      const rect = cardEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCardSize({ width: rect.width, height: rect.height });
      }
    };
    updateCardSize();
    const ro = new ResizeObserver(updateCardSize);
    ro.observe(cardEl);
    return () => ro.disconnect();
  }, [visible, stepIndex]);

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, onSkip]);

  if (!visible || !currentStep) return null;

  const vw = viewport.width;
  const vh = viewport.height;

  const hasTarget = targetRect !== null && vw > 0 && vh > 0;
  const targetCenterX = hasTarget
    ? targetRect.left + targetRect.width / 2
    : vw / 2;
  const targetCenterY = hasTarget
    ? targetRect.top + targetRect.height / 2
    : vh / 2;

  const isTargetInBottomHalf = targetCenterY > vh * 0.5;
  const alignment = currentStep.alignment ?? 'auto';
  const placeAbove =
    alignment === 'top'
      ? true
      : alignment === 'bottom'
        ? false
        : isTargetInBottomHalf;

  const desiredCardLeft = targetCenterX - cardSize.width / 2;
  const maxCardLeft = Math.max(SCREEN_MARGIN, vw - cardSize.width - SCREEN_MARGIN);
  const cardLeft = vw > 0 ? Math.min(Math.max(desiredCardLeft, SCREEN_MARGIN), maxCardLeft) : SCREEN_MARGIN;

  const cardTop = hasTarget
    ? placeAbove
      ? Math.max(SCREEN_MARGIN, targetRect.top - TARGET_PADDING - cardSize.height - CONNECTOR_GAP)
      : Math.min(
          Math.max(SCREEN_MARGIN, vh - cardSize.height - SCREEN_MARGIN),
          targetRect.top + targetRect.height + TARGET_PADDING + CONNECTOR_GAP,
        )
    : vh > 0
      ? Math.max(SCREEN_MARGIN, (vh - cardSize.height) / 2)
      : SCREEN_MARGIN;

  const padded = hasTarget
    ? {
        left: targetRect.left - TARGET_PADDING,
        top: targetRect.top - TARGET_PADDING,
        width: targetRect.width + TARGET_PADDING * 2,
        height: targetRect.height + TARGET_PADDING * 2,
      }
    : null;

  const cornerRadius = padded
    ? currentStep.isCircle
      ? padded.width / 2
      : (currentStep.cornerRadius ?? 14)
    : 14;

  // Build SVG path for scrim cutout (outer rect + inner rounded rect with evenodd)
  const cutoutPath = padded
    ? buildScrimWithCutoutPath(vw, vh, padded.left, padded.top, padded.width, padded.height, cornerRadius)
    : `M0,0 H${vw} V${vh} H0 Z`;

  // Connector cubic-bezier path
  let connectorPath = '';
  if (padded && cardSize.width > 0 && cardSize.height > 0) {
    const cardMinX = cardLeft + 20;
    const cardMaxX = cardLeft + cardSize.width - 20;
    const anchorX =
      cardMaxX >= cardMinX
        ? Math.min(Math.max(targetCenterX, cardMinX), cardMaxX)
        : cardLeft + cardSize.width / 2;

    const startX = anchorX;
    const startY = placeAbove ? cardTop + cardSize.height : cardTop;
    const endX = targetCenterX;
    const endY = placeAbove ? padded.top : padded.top + padded.height;
    const midY = (startY + endY) / 2;
    connectorPath = `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentStep.title}
      className="fixed inset-0 z-[1000] select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Spotlight SVG Layer */}
      {vw > 0 && vh > 0 ? (
        <svg
          width={vw}
          height={vh}
          viewBox={`0 0 ${vw} ${vh}`}
          className="pointer-events-none fixed inset-0"
          aria-hidden="true"
        >
          <path d={cutoutPath} fill="rgba(0, 0, 0, 0.52)" fillRule="evenodd" />

          {padded ? (
            <rect
              x={padded.left}
              y={padded.top}
              width={padded.width}
              height={padded.height}
              rx={cornerRadius}
              ry={cornerRadius}
              fill="none"
              stroke="var(--game-sky)"
              strokeOpacity={0.85}
              strokeWidth={1.75}
              style={{
                filter: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.45))',
                transition: 'all 260ms cubic-bezier(0.23, 1, 0.32, 1)',
              }}
            />
          ) : null}

          {connectorPath ? (
            <path
              d={connectorPath}
              fill="none"
              stroke="var(--game-sky)"
              strokeOpacity={0.9}
              strokeWidth={1.75}
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
          ) : null}
        </svg>
      ) : null}

      {/* Compact Guide Card */}
      <div
        ref={cardRef}
        style={{
          left: `${cardLeft}px`,
          top: `${cardTop}px`,
          transition: 'left 280ms cubic-bezier(0.22, 1, 0.36, 1), top 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="fixed z-10"
      >
        <AppGuideCard
          step={currentStep}
          stepIndex={stepIndex}
          totalSteps={steps.length}
          onNext={onNext}
          onPrevious={onPrevious}
          onSkip={onSkip}
        />
      </div>
    </div>
  );
}

function buildScrimWithCutoutPath(
  vw: number,
  vh: number,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  const rx = Math.min(r, w / 2, h / 2);
  return [
    `M0,0 H${vw} V${vh} H0 Z`,
    `M${x + rx},${y}`,
    `H${x + w - rx}`,
    `A${rx},${rx} 0 0 1 ${x + w},${y + rx}`,
    `V${y + h - rx}`,
    `A${rx},${rx} 0 0 1 ${x + w - rx},${y + h}`,
    `H${x + rx}`,
    `A${rx},${rx} 0 0 1 ${x},${y + h - rx}`,
    `V${y + rx}`,
    `A${rx},${rx} 0 0 1 ${x + rx},${y}`,
    'Z',
  ].join(' ');
}
