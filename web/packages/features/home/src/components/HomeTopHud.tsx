import {
  GameAvatar,
  GameStatPill,
  GameText,
  HoverTiltSurface,
  ProfileIcon,
  RubySubscriptionButton,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';
import type { HomeIntent } from '../HomeContract.js';
import { JourneyLeitnerEdgePill } from './JourneyLeitnerEdgePill.js';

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
  return (
    <header className="home-top-hud">
      <div className="home-hud-profile">
        <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
          <button
            type="button"
            aria-label="پروفایل من"
            onClick={() => onIntent({ type: 'OPEN_PROFILE' })}
            className="home-hud-glass-btn ai-glass-surface ai-pressable ai-pressable-hover inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-0 rounded-full p-0 text-[var(--game-text-primary)] md:gap-2 md:pl-2 md:pr-3.5"
          >
            {userAvatarUrl ? (
              <GameAvatar name="User" imageUrl={userAvatarUrl} size={isDesktop ? 28 : 38} />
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

      <div className="home-hud-stars">
        <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
          {isDesktop ? (
            <GameStatPill
              text={`${toFaDigits(totalStarsEarned)} ستاره`}
              icon={<StarIcon style={{ width: '16px', height: '16px' }} />}
              accent="var(--game-gold)"
              containerColor="var(--home-hud-glass-bg)"
              borderColor="var(--home-hud-glass-border)"
              className="home-hud-stars-pill"
              ariaLabel="جدول رده‌بندی"
              onClick={() => onIntent({ type: 'OPEN_LEADERBOARD' })}
            />
          ) : (
            <button
              type="button"
              aria-label="جدول رده‌بندی"
              onClick={() => onIntent({ type: 'OPEN_LEADERBOARD' })}
              className="home-hud-glass-btn ai-glass-surface ai-pressable ai-pressable-hover relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full p-0 text-[var(--game-gold)]"
            >
              <StarIcon
                style={{ width: '18px', height: '18px' }}
                className="-translate-x-[3px] -translate-y-[2px]"
              />
              <span className="pointer-events-none absolute right-[5px] bottom-[5px] inline-flex h-[15px] min-w-[15px] items-center justify-center rounded-full border border-[var(--game-gold)]/45 bg-white/85 px-1 text-[9px] font-bold leading-none text-[var(--game-gold)] dark:bg-black/60">
                {toFaDigits(totalStarsEarned)}
              </span>
            </button>
          )}
        </HoverTiltSurface>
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
