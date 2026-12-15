import type { CSSProperties } from 'react';
import { GameText } from './GameText.js';
import { LoaderGooeyBlobs } from './LoaderGooeyBlobs.js';

export interface AppLoadingIndicatorProps {
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly color?: string;
  readonly trackColor?: string;
  readonly label?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function AppLoadingIndicator({
  size = 28,
  strokeWidth,
  color = 'var(--game-blue)',
  trackColor,
  label = 'در حال بارگذاری',
  className,
  style,
}: AppLoadingIndicatorProps) {
  const resolvedStroke = strokeWidth ?? Math.min(3.5, Math.max(2, size * 0.085));
  const radius = (size - resolvedStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.72;

  return (
    <span
      role="progressbar"
      aria-label={label}
      className={className}
      style={{
        display: 'inline-flex',
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="ai-spinner"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor ?? color}
          strokeOpacity={trackColor ? 1 : 0.16}
          strokeWidth={resolvedStroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={resolvedStroke}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
    </span>
  );
}

export interface AppLoadingViewProps {
  readonly text?: string;
  readonly indicatorSize?: number;
  readonly color?: string;
  readonly textSize?: number;
  readonly textColor?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly testId?: string;
  readonly live?: boolean;
}

export function AppLoadingView({
  text,
  indicatorSize = 20,
  color = 'var(--game-blue)',
  textSize = 14,
  textColor = 'var(--game-text-secondary)',
  className,
  style,
  testId,
  live = false,
}: AppLoadingViewProps) {
  return (
    <div
      className={className}
      data-testid={testId}
      role={live ? 'status' : undefined}
      aria-live={live ? 'polite' : undefined}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        minHeight: 'inherit',
        padding: '24px',
        gap: '14px',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <LoaderGooeyBlobs size={indicatorSize} color={color} label={text ?? 'در حال بارگذاری'} />
      {text ? (
        <GameText size={textSize} color={textColor} align="center">
          {text}
        </GameText>
      ) : null}
    </div>
  );
}
