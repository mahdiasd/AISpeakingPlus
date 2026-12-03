import type { CSSProperties } from 'react';
import { GameText } from '@aispeaking/ui';

export interface LeaderboardNameProps {
  readonly name: string;
  readonly size?: number;
  readonly bold?: boolean;
  readonly color?: string;
  readonly maxLines?: number;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/**
 * BiDi-safe learner display name: Latin/mixed usernames are wrapped with
 * `dir="ltr"` + `unicode-bidi: isolate` so they never corrupt the RTL layout.
 */
export function LeaderboardName({
  name,
  size = 14,
  bold = true,
  color = 'var(--game-text-primary)',
  maxLines = 1,
  className,
  style,
}: LeaderboardNameProps) {
  return (
    <GameText
      size={size}
      bold={bold}
      color={color}
      maxLines={maxLines}
      dir="ltr"
      className={`leaderboard-name ${className ?? ''}`}
      style={{ unicodeBidi: 'isolate', ...style }}
    >
      {name}
    </GameText>
  );
}
