import { GameAvatar, resolveProfileAvatarUrl, toFaDigits } from '@aispeaking/ui';
import type { LeaderboardEntry } from '@aispeaking/domain/models/leaderboard';
import { LeaderboardName } from './LeaderboardName.js';
import { StarScorePill } from './StarScorePill.js';

export interface LeaderboardRankRowProps {
  readonly entry: LeaderboardEntry;
  readonly isCurrentUser?: boolean;
}

/** A single Rank 4+ frosted glass row: Persian rank, avatar, name, stages, and stars. */
export function LeaderboardRankRow({ entry, isCurrentUser = false }: LeaderboardRankRowProps) {
  return (
    <div
      className={`leaderboard-row${isCurrentUser ? ' is-current-user' : ''}`}
      data-testid={`leaderboard-row-${entry.userId}`}
    >
      <div className="leaderboard-row-main">
        <span className="leaderboard-row-rank">{toFaDigits(entry.rank)}</span>

        <GameAvatar
          name={entry.displayName}
          imageUrl={resolveProfileAvatarUrl(entry.avatarUrl)}
          size={42}
          ringColor={isCurrentUser ? 'var(--game-sky)' : 'var(--game-stroke)'}
        />

        <div className="leaderboard-row-meta">
          <div className="leaderboard-row-name-line">
            <LeaderboardName
              name={entry.displayName}
              size={14}
              color={isCurrentUser ? 'var(--game-sky)' : 'var(--game-text-primary)'}
            />
            {isCurrentUser ? <span className="leaderboard-row-you-badge">تو</span> : null}
          </div>
          <span className="leaderboard-row-sub">
            {`${toFaDigits(entry.completedStages)} مرحله تکمیل‌شده`}
          </span>
        </div>
      </div>

      <StarScorePill stars={entry.totalStars} accent="var(--game-gold)" fontSize={12} iconSize={13} />
    </div>
  );
}
