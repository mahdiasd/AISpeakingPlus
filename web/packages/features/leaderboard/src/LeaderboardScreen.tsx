import {
  AppBackButton,
  AppLoadingIndicator,
  GameButton,
  GameText,
  GlassCard,
  NoiseBg,
  RefreshIcon,
} from '@aispeaking/ui';
import {
  LEADERBOARD_TITLE,
  selectPodiumEntries,
  shouldShowCurrentUserStanding,
  type LeaderboardIntent,
  type LeaderboardUiState,
} from './LeaderboardContract.js';
import { TopThreePodium } from './TopThreePodium.js';
import { LeaderboardRankRow } from './LeaderboardRankRow.js';
import { CurrentUserStandingBar } from './CurrentUserStandingBar.js';
import './LeaderboardScreen.css';

export interface LeaderboardScreenProps {
  readonly uiState: LeaderboardUiState;
  readonly onIntent: (intent: LeaderboardIntent) => void;
}

/**
 * Standalone `/leaderboard` screen: RTL sticky glass header, Top-3 tiered podium,
 * Rank 4+ glass list, and a sticky bottom current-user standing bar.
 * Loading, error-with-retry, and empty states are all handled gracefully.
 */
export function LeaderboardScreen({ uiState, onIntent }: LeaderboardScreenProps) {
  const { leaderboard } = uiState;
  const items = leaderboard?.items ?? [];
  const podium = selectPodiumEntries(items);
  const currentUserRank = leaderboard?.currentUserRank ?? null;
  const showStandingBar = shouldShowCurrentUserStanding(leaderboard);
  const isEmpty = leaderboard !== null && items.length === 0;

  return (
    <main dir="rtl" className="leaderboard-root">
      <NoiseBg />

      <header className="leaderboard-topbar">
        <div className="leaderboard-topbar-inner">
          <div className="leaderboard-topbar-start">
            <AppBackButton onClick={() => onIntent({ type: 'BACK_CLICKED' })} />
          </div>

          <div className="leaderboard-topbar-title">
            <div className="leaderboard-title-pill ai-glass-surface">
              <GameText size={16} lineHeight={22} bold align="center">
                {LEADERBOARD_TITLE}
              </GameText>
            </div>
          </div>

          <div className="leaderboard-topbar-end">
            <button
              type="button"
              className="leaderboard-refresh-btn ai-glass-surface ai-pressable ai-pressable-hover"
              aria-label="بروزرسانی جدول رده‌بندی"
              aria-busy={uiState.isRefreshing}
              disabled={uiState.isRefreshing}
              onClick={() => onIntent({ type: 'REFRESH' })}
            >
              <RefreshIcon
                className={`leaderboard-refresh-icon${
                  uiState.isRefreshing ? ' is-spinning' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {uiState.isLoading && leaderboard === null ? (
        <div className="leaderboard-center-state">
          <AppLoadingIndicator size={42} color="var(--game-blue)" />
          <GameText size={14} color="var(--game-text-secondary)" align="center">
            در حال بارگذاری جدول برترین‌ها…
          </GameText>
        </div>
      ) : leaderboard === null ? (
        <div className="leaderboard-center-state">
          <GameText size={14} lineHeight={22} color="var(--game-text-secondary)" align="center">
            {uiState.errorMessage ?? 'خطا در بارگذاری جدول رده‌بندی. لطفاً دوباره تلاش کنید.'}
          </GameText>
          <GameButton
            text="تلاش دوباره"
            onClick={() => onIntent({ type: 'REFRESH' })}
            style={{ width: '200px' }}
          />
        </div>
      ) : isEmpty ? (
        <div className="leaderboard-center-state">
          <GameText size={14} lineHeight={22} color="var(--game-text-secondary)" align="center">
            هنوز رتبه‌ای ثبت نشده است. اولین مرحله را کامل کن تا در جدول برترین‌ها ظاهر شوی!
          </GameText>
        </div>
      ) : (
        <div
          className={`leaderboard-body${
            showStandingBar ? ' leaderboard-body--with-standing-bar' : ''
          }`}
        >
          <TopThreePodium
            first={podium.first}
            second={podium.second}
            third={podium.third}
            currentUserId={currentUserRank?.userId ?? null}
          />

          {podium.rest.length > 0 ? (
            <GlassCard
              as="section"
              tone="slate"
              borderRadius={26}
              className="leaderboard-list-card"
              contentClassName="leaderboard-list-content"
              aria-label="رتبه‌های چهارم به بعد"
            >
              {podium.rest.map((entry) => (
                <LeaderboardRankRow
                  key={entry.userId}
                  entry={entry}
                  isCurrentUser={currentUserRank?.userId === entry.userId}
                />
              ))}
            </GlassCard>
          ) : (
            <div className="leaderboard-list-empty">
              <GameText size={13} lineHeight={20} color="var(--game-text-secondary)" align="center">
                رتبه‌های بعدی با پیوستن مسافران جدید تکمیل می‌شوند. برای حفظ جایگاهت مراحل را
                ادامه بده!
              </GameText>
            </div>
          )}
        </div>
      )}

      {showStandingBar && currentUserRank ? (
        <CurrentUserStandingBar entry={currentUserRank} />
      ) : null}
    </main>
  );
}
