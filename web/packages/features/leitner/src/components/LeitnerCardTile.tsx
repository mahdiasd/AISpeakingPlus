import { ClockIcon, GameText, GlassCard } from '@aispeaking/ui';
import type { LeitnerCard } from '@aispeaking/domain/models/leitner';
import { formatLeitnerDueLabel, leitnerBoxLabel } from '../LeitnerContract.js';

export interface LeitnerCardTileProps {
  readonly card: LeitnerCard;
  readonly isDue: boolean;
  readonly onOpen: (cardId: string) => void;
}

/**
 * Single flashcard tile in the Leitner grid. Tone (ambient glow + border) is derived from
 * the box tier so each box reads distinctly at a glance.
 */
export function LeitnerCardTile({ card, isDue, onOpen }: LeitnerCardTileProps) {
  return (
    <GlassCard
      tone="slate"
      borderRadius={20}
      interactive
      className="leitner-tile"
      contentClassName="leitner-tile-content"
      aria-label={`${card.headword} — ${leitnerBoxLabel(card.boxNumber)}`}
      onClick={() => onOpen(card.id)}
    >
      <div className="leitner-tile-head">
        <span className="leitner-tile-box">{leitnerBoxLabel(card.boxNumber)}</span>
        {isDue ? <span className="leitner-tile-due-dot" aria-label="آماده مرور" role="img" /> : null}
      </div>

      <div className="leitner-tile-word" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
        {card.headword}
      </div>

      {card.phonetic ? (
        <div className="leitner-tile-phonetic" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
          {card.phonetic}
        </div>
      ) : null}

      <GameText
        size={12}
        lineHeight={19}
        color="var(--game-text-secondary)"
        maxLines={2}
        className="leitner-tile-meaning"
      >
        {card.meaningFa}
      </GameText>

      <div className={`leitner-tile-foot${isDue ? ' is-due' : ''}`}>
        <ClockIcon className="leitner-tile-cal-icon" />
        <span className="leitner-tile-due-label">{formatLeitnerDueLabel(card.nextReviewAt)}</span>
      </div>
    </GlassCard>
  );
}
