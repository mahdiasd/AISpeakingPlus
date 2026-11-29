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

function LeaderboardEntryRow({ entry }: { readonly entry: LeaderboardEntry }) {
  return (
    <div
      style={{
        width: '100%',
        borderRadius: '12px',
        background: 'var(--game-panel-raised)',
        border: '1px solid var(--game-stroke)',
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <div
          style={{
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            fontSize: entry.rank <= 3 ? '20px' : '14px',
            fontWeight: 700,
            color: 'var(--game-text-secondary)',
          }}
        >
          {rankBadge(entry.rank)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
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

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        <span aria-hidden="true" style={{ fontSize: '14px' }}>
          ⭐
        </span>
        <GameText size={15} bold color="var(--game-gold)">
          {toFaDigits(entry.totalStars)}
        </GameText>
      </div>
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
      <div
        style={{
          width: '100%',
          padding: '16px 20px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <GameText size={20} bold align="center">
            🏆 جدول رده‌بندی مسافران
          </GameText>
          <GameText size={13} color="var(--game-text-secondary)" align="center">
            بر اساس بیشترین ستاره‌ها و مراحل کامل‌شده
          </GameText>
        </div>

        {isLoading && !leaderboard ? (
          <div style={{ padding: '28px 0' }}>
            <AppLoadingIndicator size={32} color="var(--game-gold)" />
          </div>
        ) : leaderboard ? (
          <>
            {leaderboard.currentUserRank ? (
              <div
                style={{
                  width: '100%',
                  borderRadius: '16px',
                  background: 'var(--game-support-badge-bg)',
                  border: '1px solid var(--game-support-badge-border)',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '9999px',
                      background: 'var(--game-blue)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '14px',
                    }}
                  >
                    {`#${toFaDigits(leaderboard.currentUserRank.rank)}`}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <GameText size={15} bold>
                      رتبه تو
                    </GameText>
                    <GameText size={12} color="var(--game-blue)">
                      {`${toFaDigits(leaderboard.currentUserRank.completedStages)} مرحله کامل‌شده`}
                    </GameText>
                  </div>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span aria-hidden="true" style={{ fontSize: '16px' }}>
                    ⭐
                  </span>
                  <GameText size={18} bold color="var(--game-gold)">
                    {toFaDigits(leaderboard.currentUserRank.totalStars)}
                  </GameText>
                </div>
              </div>
            ) : null}

            <div
              style={{
                width: '100%',
                maxHeight: '360px',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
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
