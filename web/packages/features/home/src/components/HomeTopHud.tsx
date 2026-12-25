import {
  GameAvatar,
  GameText,
  HoverTiltSurface,
  ProfileIcon,
  resolveProfileAvatarUrl,
  RubySubscriptionButton,
  StarsBadgeButton,
} from '@aispeaking/ui';
import type { HomeIntent } from '../HomeContract.js';
import { JourneyLeitnerEdgePill } from './JourneyLeitnerEdgePill.js';

function resolveHudAvatarSrc(raw: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|data:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return resolveProfileAvatarUrl(trimmed);
}

export interface HomeTopHudProps {
  readonly isDesktop: boolean;
  readonly isSubscriber: boolean;
  readonly subText: string;
  readonly userAvatarUrl: string | null;
  readonly totalStarsEarned: number;
  readonly dueLeitnerCardsCount: number;
  readonly onIntent: (intent: HomeIntent) => void;
}

export function HomeTopHud({
  isDesktop,
  isSubscriber,
  subText,
  userAvatarUrl,
  totalStarsEarned,
  dueLeitnerCardsCount,
  onIntent,
}: HomeTopHudProps) {
  const resolvedAvatarSrc = resolveHudAvatarSrc(userAvatarUrl);

  return (
    <header className="home-top-hud">
      <div className="home-hud-profile">
        <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
          <button
            type="button"
            data-guide-target="home_profile"
            aria-label="پروفایل من"
            onClick={() => onIntent({ type: 'OPEN_PROFILE' })}
            className="home-hud-glass-btn ai-glass-surface ai-pressable ai-pressable-hover inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-0 rounded-full p-0 text-[var(--game-text-primary)] md:gap-2 md:pl-2 md:pr-3.5"
          >
            {resolvedAvatarSrc ? (
              <GameAvatar name="User" imageUrl={resolvedAvatarSrc} size={isDesktop ? 28 : 38} />
            ) : (
              <ProfileIcon style={{ width: '20px', height: '20px' }} />
            )}
            {isDesktop ? (
              <GameText size={13} bold maxLines={1}>
                پروفایل
              </GameText>
            ) : null}
          </button>
        </HoverTiltSurface>
      </div>

      <div className="home-hud-subscription">
        <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={140} borderRadius="22px">
          <RubySubscriptionButton
            text={subText}
            isSubscriber={isSubscriber}
            onClick={() => onIntent({ type: 'OPEN_SUBSCRIPTION' })}
          />
        </HoverTiltSurface>
      </div>

      <div className="home-hud-stars" data-guide-target="home_leaderboard">
        <StarsBadgeButton
          starsCount={totalStarsEarned}
          isDesktop={isDesktop}
          ariaLabel="جدول رده‌بندی"
          onClick={() => onIntent({ type: 'OPEN_LEADERBOARD' })}
        />
      </div>

      {isDesktop ? (
        <div className="home-hud-leitner">
          <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={140} borderRadius="9999px">
            <JourneyLeitnerEdgePill
              dueCount={dueLeitnerCardsCount}
              collapsible={false}
              onClick={() => onIntent({ type: 'OPEN_LEITNER' })}
            />
          </HoverTiltSurface>
        </div>
      ) : null}
    </header>
  );
}
