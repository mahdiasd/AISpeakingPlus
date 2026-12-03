import { GameAvatar, resolveProfileAvatarUrl, toFaDigits } from '@aispeaking/ui';
import type { LeaderboardEntry } from '@aispeaking/domain/models/leaderboard';
import { LeaderboardName } from './LeaderboardName.js';
import { StarScorePill } from './StarScorePill.js';

export interface CurrentUserStandingBarProps {
  readonly entry: LeaderboardEntry;
}

/**
 * Pinned bottom glass HUD bar showing the authenticated learner's personal rank.
 * Rendered only when the current user is ranked outside the Top 3.
 */
export function CurrentUserStandingBar({ entry }: CurrentUserStandingBarProps) {
  return (
    <div
      className="leaderboard-standing-bar ai-glass-surface"
      role="status"
      aria-label="جایگاه تو در جدول"
      data-testid="leaderboard-standing-bar"
    >
      <div className="leaderboard-standing-main">
        <span className="leaderboard-standing-rank">{`#${toFaDigits(entry.rank)}`}</span>

        <GameAvatar
          name={entry.displayName}
          imageUrl={resolveProfileAvatarUrl(entry.avatarUrl)}
          size={38}
          ringColor="var(--game-sky)"
        />

        <div className="leaderboard-standing-meta">
          <div className="leaderboard-standing-line">
            <span className="leaderboard-standing-label">جایگاه تو</span>
            <LeaderboardName
              name={`(${entry.displayName})`}
              size={11}
              bold={false}
              color="var(--game-text-secondary)"
            />
          </div>
          <span className="leaderboard-standing-rank-text">
            {`رتبه ${toFaDigits(entry.rank)} مسافران`}
          </span>
        </div>
      </div>

      <StarScorePill stars={entry.totalStars} accent="var(--game-gold)" fontSize={12} iconSize={14} />
    </div>
  );
}
