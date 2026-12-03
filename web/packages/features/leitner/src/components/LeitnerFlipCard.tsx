import { GameText } from '@aispeaking/ui';
import type { LeitnerCard } from '@aispeaking/domain/models/leitner';
import { leitnerBoxLabel } from '../LeitnerContract.js';
import { LeitnerAudioButton } from './LeitnerAudioButton.js';

export interface LeitnerFlipCardProps {
  readonly card: LeitnerCard;
  readonly revealed: boolean;
  readonly onToggleReveal: () => void;
  readonly variant?: 'detail' | 'review';
}

/**
 * Interactive 3D flip card: the front shows the English prompt (word + IPA) and the back
 * reveals the Persian meaning, example sentences and pronunciation playback.
 */
export function LeitnerFlipCard({
  card,
  revealed,
  onToggleReveal,
  variant = 'detail',
}: LeitnerFlipCardProps) {
  return (
    <div
      className={`leitner-flip leitner-flip--${variant}${revealed ? ' is-revealed' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={revealed ? 'نمایش واژه انگلیسی' : 'نمایش معنی فارسی'}
      data-testid="leitner-flip-card"
      onClick={onToggleReveal}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onToggleReveal();
        }
      }}
    >
      <div className="leitner-flip-inner">
        <div className="leitner-flip-face leitner-flip-front">
          <span className="leitner-flip-box">{leitnerBoxLabel(card.boxNumber)}</span>
          <div className="leitner-flip-word" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            {card.headword}
          </div>
          {card.phonetic ? (
            <div className="leitner-flip-phonetic" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {card.phonetic}
            </div>
          ) : null}
          <span className="leitner-flip-hint">برای دیدن معنی لمس کنید</span>
        </div>

        <div className="leitner-flip-face leitner-flip-back">
          <GameText size={18} lineHeight={28} bold align="center">
            {card.meaningFa}
          </GameText>
          {card.exampleEn ? (
            <p className="leitner-flip-example" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {card.exampleEn}
            </p>
          ) : null}
          {card.exampleFa ? <p className="leitner-flip-example-fa">{card.exampleFa}</p> : null}
          {card.audioUrl ? <LeitnerAudioButton audioUrl={card.audioUrl} /> : null}
        </div>
      </div>
    </div>
  );
}
