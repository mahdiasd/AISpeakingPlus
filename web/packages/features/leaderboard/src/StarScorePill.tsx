import type { CSSProperties } from 'react';
import { GameText, StarIcon, toFaDigits } from '@aispeaking/ui';

export interface StarScorePillProps {
  readonly stars: number;
  readonly accent?: string;
  readonly fontSize?: number;
  readonly iconSize?: number;
  readonly suffix?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/**
 * Shared frosted star-score capsule reused across the podium, rank rows, and
 * the current-user standing bar.
 */
export function StarScorePill({
  stars,
  accent = 'var(--game-gold)',
  fontSize = 12,
  iconSize = 13,
  suffix,
  className,
  style,
}: StarScorePillProps) {
  return (
    <span
      className={`leaderboard-star-pill ${className ?? ''}`}
      style={{ '--star-pill-accent': accent, ...style } as CSSProperties}
    >
      <StarIcon style={{ width: `${iconSize}px`, height: `${iconSize}px`, color: accent }} />
      <GameText size={fontSize} bold color="var(--game-text-primary)">
        {suffix ? `${toFaDigits(stars)} ${suffix}` : toFaDigits(stars)}
      </GameText>
    </span>
  );
}
