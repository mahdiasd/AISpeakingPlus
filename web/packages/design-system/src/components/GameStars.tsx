import type { CSSProperties } from 'react';
import { StarIcon, StarOutlineIcon } from '../icons/Icons.js';

export interface GameStarsProps {
  readonly stars: number;
  readonly total?: number;
  readonly size?: number;
  readonly spacing?: number;
  readonly earnedTint?: string;
  readonly emptyTint?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function GameStars({
  stars,
  total = 3,
  size = 28,
  spacing = 4,
  earnedTint = 'var(--game-gold)',
  emptyTint = 'var(--game-text-muted)',
  className,
  style,
}: GameStarsProps) {
  return (
    <div
      className={className}
      aria-label={`${stars} از ${total} ستاره`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${spacing}px`,
        ...style,
      }}
    >
      {Array.from({ length: total }, (_, index) => {
        const earned = index < stars;
        return earned ? (
          <StarIcon
            key={index}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              color: earnedTint,
              flexShrink: 0,
            }}
          />
        ) : (
          <StarOutlineIcon
            key={index}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              color: emptyTint,
              flexShrink: 0,
            }}
          />
        );
      })}
    </div>
  );
}
