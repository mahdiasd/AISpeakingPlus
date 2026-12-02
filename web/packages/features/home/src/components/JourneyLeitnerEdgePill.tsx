import { useEffect, useState } from 'react';
import { flashcardIconSrc, GameText, toFaDigits } from '@aispeaking/ui';

export interface JourneyLeitnerEdgePillProps {
  readonly dueCount: number;
  readonly onClick: () => void;
}

export function JourneyLeitnerEdgePill({ dueCount, onClick }: JourneyLeitnerEdgePillProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExpanded(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="home-leitner-pill-anchor">
      <button
        type="button"
        onClick={onClick}
        aria-label="جعبه لایتنر"
        className="home-leitner-pill ai-glass-surface"
      >
        <div
          dir="rtl"
          className={`home-leitner-label-wrap${isExpanded ? ' expanded' : ''}`}
        >
          <div className="home-leitner-label-inner">
            <GameText
              size={12}
              bold
              color={dueCount > 0 ? '#06B6D4' : 'var(--game-text-primary)'}
              maxLines={1}
            >
              جعبه لایتنر
            </GameText>
          </div>
        </div>

        <div className="relative flex h-[26px] w-[26px] shrink-0 items-center justify-center">
          <img
            src={flashcardIconSrc}
            alt="جعبه لایتنر"
            className="h-6 w-6 object-contain"
          />
          {dueCount > 0 ? (
            <span className="absolute -top-[3px] -left-[3px] box-border inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#06B6D4] px-[3px] text-[9px] font-bold text-white">
              {toFaDigits(dueCount)}
            </span>
          ) : null}
        </div>
      </button>
    </div>
  );
}
