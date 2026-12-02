import { GameStatPill } from './GameStatPill.js';
import { HoverTiltSurface } from './HoverTiltSurface.js';
import { StarIcon } from '../icons/Icons.js';
import { toFaDigits } from '../utils/faDigits.js';
import { useIsDesktop } from '../hooks/useMediaQuery.js';

export interface StarsBadgeButtonProps {
  readonly starsCount: number;
  readonly isDesktop?: boolean;
  readonly ariaLabel?: string;
  readonly onClick?: () => void;
  readonly className?: string;
}

/**
 * Reusable frosted-glass stars HUD pill (desktop) / cycling star circle (mobile).
 * Shared between HomeTopHud and StageListScreen.
 */
export function StarsBadgeButton({
  starsCount,
  isDesktop: isDesktopProp,
  ariaLabel,
  onClick,
  className,
}: StarsBadgeButtonProps) {
  const mediaDesktop = useIsDesktop();
  const isDesktop = isDesktopProp ?? mediaDesktop;
  const formattedCount = toFaDigits(starsCount);
  const label = ariaLabel ?? `مجموع ستاره‌ها: ${formattedCount}`;

  return (
    <HoverTiltSurface tiltDeg={10} hoverScale={1.03} glareRadius={120} borderRadius="9999px">
      {isDesktop ? (
        <GameStatPill
          text={`${formattedCount} ستاره`}
          icon={<StarIcon style={{ width: '16px', height: '16px' }} />}
          accent="var(--game-gold)"
          containerColor="var(--ai-hud-glass-bg)"
          borderColor="var(--ai-hud-glass-border)"
          className={`ai-hud-stars-pill ${className ?? ''}`}
          ariaLabel={label}
          onClick={onClick}
        />
      ) : (
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          disabled={!onClick}
          className={`ai-hud-glass-btn ai-glass-surface ai-pressable ai-pressable-hover relative inline-flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full p-0 text-[var(--game-gold)] disabled:cursor-default ${className ?? ''}`}
        >
          <span className="ai-star-cycle-icon pointer-events-none absolute inset-0 flex items-center justify-center">
            <StarIcon style={{ width: '20px', height: '20px' }} />
          </span>
          <span className="ai-star-cycle-count pointer-events-none absolute inset-0 flex items-center justify-center text-[16px] font-bold leading-none text-[var(--game-gold)] opacity-0">
            {formattedCount}
          </span>
        </button>
      )}
    </HoverTiltSurface>
  );
}
