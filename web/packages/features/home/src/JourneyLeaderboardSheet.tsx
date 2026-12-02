import type { JourneyLeaderboard, LeaderboardEntry } from '@aispeaking/domain/models/leaderboard';
import { AppLoadingIndicator, GameSheet, GameText, toFaDigits } from '@aispeaking/ui';

export interface JourneyLeaderboardSheetProps {
  readonly visible: boolean;
  readonly isLoading: boolean;
  readonly leaderboard: JourneyLeaderboard | null;
  readonly onDismiss: () => void;
}

function rankBadge(rank: number): string {
  switch (rank) {
    case 1:
      return '🥇';
    case 2:
      return '🥈';
    case 3:
      return '🥉';
    default:
      return toFaDigits(rank);
  }
}

function StarCountBadge({
  stars,
  iconSize,
  textSize,
}: {
  readonly stars: number;
  readonly iconSize: number;
  readonly textSize: number;
}) {
  return (
    <div className="inline-flex shrink-0 items-center gap-1">
      <span aria-hidden="true" style={{ fontSize: `${iconSize}px` }}>
        ⭐
      </span>
      <GameText size={textSize} bold color="var(--game-gold)">
        {toFaDigits(stars)}
      </GameText>
    </div>
  );
}

function LeaderboardEntryRow({ entry }: { readonly entry: LeaderboardEntry }) {
  return (
    <div className="box-border flex w-full items-center justify-between rounded-xl border border-[var(--game-stroke)] bg-[var(--game-panel-raised)] px-3.5 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center font-bold text-[var(--game-text-secondary)] ${
            entry.rank <= 3 ? 'text-[20px]' : 'text-[14px]'
          }`}
        >
          {rankBadge(entry.rank)}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <GameText
            size={14}
            bold
            maxLines={1}
            style={{ unicodeBidi: 'isolate' }}
          >
            {entry.displayName}
          </GameText>
          <GameText size={11} color="var(--game-text-secondary)">
            {`${toFaDigits(entry.completedStages)} مرحله`}
          </GameText>
        </div>
      </div>

      <StarCountBadge stars={entry.totalStars} iconSize={14} textSize={15} />
    </div>
  );
}

export function JourneyLeaderboardSheet({
  visible,
  isLoading,
  leaderboard,
  onDismiss,
}: JourneyLeaderboardSheetProps) {
  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="جدول رده‌بندی مسافران">
      <div className="box-border flex w-full flex-col items-center gap-3.5 px-5 pt-4 pb-6">
        <div className="flex flex-col items-center gap-1">
          <GameText size={20} bold align="center">
            🏆 جدول رده‌بندی مسافران
          </GameText>
          <GameText size={13} color="var(--game-text-secondary)" align="center">
            بر اساس بیشترین ستاره‌ها و مراحل کامل‌شده
          </GameText>
        </div>

        {isLoading && !leaderboard ? (
          <div className="py-7">
            <AppLoadingIndicator size={32} color="var(--game-gold)" />
          </div>
        ) : leaderboard ? (
          <>
            {leaderboard.currentUserRank ? (
              <div className="box-border flex w-full items-center justify-between rounded-2xl border border-[var(--game-support-badge-border)] bg-[var(--game-support-badge-bg)] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--game-blue)] text-[14px] font-bold text-white">
                    {`#${toFaDigits(leaderboard.currentUserRank.rank)}`}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <GameText size={15} bold>
                      رتبه تو
                    </GameText>
                    <GameText size={12} color="var(--game-blue)">
                      {`${toFaDigits(leaderboard.currentUserRank.completedStages)} مرحله کامل‌شده`}
                    </GameText>
                  </div>
                </div>

                <StarCountBadge
                  stars={leaderboard.currentUserRank.totalStars}
                  iconSize={16}
                  textSize={18}
                />
              </div>
            ) : null}

            <div className="flex max-h-[360px] w-full flex-col gap-2 overflow-y-auto overscroll-contain">
              {leaderboard.items.length === 0 ? (
                <GameText
                  size={13}
                  color="var(--game-text-secondary)"
                  align="center"
                  style={{ padding: '20px 0' }}
                >
                  هنوز امتیازی ثبت نشده است.
                </GameText>
              ) : (
                leaderboard.items.map((entry) => (
                  <LeaderboardEntryRow key={entry.userId} entry={entry} />
                ))
              )}
            </div>
          </>
        ) : (
          <GameText size={13} color="var(--game-text-secondary)" align="center">
            اطلاعات رده‌بندی در دسترس نیست.
          </GameText>
        )}
      </div>
    </GameSheet>
  );
}
