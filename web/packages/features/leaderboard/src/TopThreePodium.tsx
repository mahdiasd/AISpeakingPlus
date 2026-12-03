import { GameAvatar, resolveProfileAvatarUrl, toFaDigits } from '@aispeaking/ui';
import type { LeaderboardEntry } from '@aispeaking/domain/models/leaderboard';
import { LeaderboardName } from './LeaderboardName.js';
import { StarScorePill } from './StarScorePill.js';

export interface TopThreePodiumProps {
  readonly first: LeaderboardEntry | null;
  readonly second: LeaderboardEntry | null;
  readonly third: LeaderboardEntry | null;
  readonly currentUserId?: string | null;
}

interface PodiumSlot {
  readonly rank: 1 | 2 | 3;
  readonly entry: LeaderboardEntry | null;
  readonly medal: string;
  readonly ringColor: string;
  readonly starAccent: string;
  readonly toneClass: string;
  readonly avatarSize: number;
}

/**
 * Tiered Top-3 podium (Gold #1 tallest centre, Silver #2 left, Bronze #3 right).
 * Composed LTR so the Olympic arrangement survives the RTL page direction.
 * Renders gracefully for 0/1/2/3+ entries by leaving missing slots as placeholders.
 */
export function TopThreePodium({ first, second, third, currentUserId }: TopThreePodiumProps) {
  const slots: readonly PodiumSlot[] = [
    {
      rank: 2,
      entry: second,
      medal: '🥈',
      ringColor: 'rgba(192, 192, 192, 0.95)',
      starAccent: 'var(--game-gold)',
      toneClass: 'leaderboard-podium-col--silver',
      avatarSize: 54,
    },
    {
      rank: 1,
      entry: first,
      medal: '🥇',
      ringColor: '#FFD700',
      starAccent: '#FFD700',
      toneClass: 'leaderboard-podium-col--gold',
      avatarSize: 68,
    },
    {
      rank: 3,
      entry: third,
      medal: '🥉',
      ringColor: 'rgba(205, 127, 50, 0.95)',
      starAccent: 'var(--game-gold)',
      toneClass: 'leaderboard-podium-col--bronze',
      avatarSize: 54,
    },
  ];

  return (
    <section dir="ltr" className="leaderboard-podium" aria-label="سکوی سه نفر برتر">
      {slots.map((slot) => {
        const isCurrentUser =
          slot.entry !== null && currentUserId != null && slot.entry.userId === currentUserId;

        return (
          <div key={slot.rank} className={`leaderboard-podium-col ${slot.toneClass}`}>
            <div className="leaderboard-podium-head">
              <div
                className={`leaderboard-podium-avatar-wrap${isCurrentUser ? ' is-current-user' : ''}`}
              >
                {slot.entry ? (
                  <GameAvatar
                    name={slot.entry.displayName}
                    imageUrl={resolveProfileAvatarUrl(slot.entry.avatarUrl)}
                    size={slot.avatarSize}
                    ringColor={slot.ringColor}
                  />
                ) : (
                  <span className="leaderboard-podium-empty-avatar" aria-hidden="true">
                    —
                  </span>
                )}
                <span className="leaderboard-podium-medal" aria-hidden="true">
                  {slot.medal}
                </span>
              </div>
            </div>

            <div className="leaderboard-podium-name">
              {slot.entry ? (
                <LeaderboardName
                  name={slot.entry.displayName}
                  size={slot.rank === 1 ? 14 : 12}
                  maxLines={1}
                />
              ) : (
                <span className="leaderboard-podium-empty-name">هنوز خالی</span>
              )}
            </div>

            <StarScorePill
              stars={slot.entry?.totalStars ?? 0}
              accent={slot.starAccent}
              fontSize={11}
              iconSize={12}
            />

            <div className="leaderboard-podium-pedestal" aria-hidden="true">
              <span className="leaderboard-podium-pedestal-rim" />
              <span className="leaderboard-podium-rank-number">{toFaDigits(slot.rank)}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
