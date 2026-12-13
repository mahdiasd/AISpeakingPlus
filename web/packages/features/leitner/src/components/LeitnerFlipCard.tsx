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
  const isDetail = variant === 'detail';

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
          <span className={`leitner-flip-box${isDetail ? ' is-detail-side' : ''}`}>
            {isDetail ? 'روی کارت' : leitnerBoxLabel(card.boxNumber)}
          </span>
          <div className="leitner-flip-word" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            {card.headword}
          </div>
          {card.phonetic ? (
            <div className="leitner-flip-phonetic" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {card.phonetic}
            </div>
          ) : null}
          {isDetail && card.audioUrl ? (
            <LeitnerAudioButton audioUrl={card.audioUrl} text="تلفظ" iconSize={16} />
          ) : null}
          <span className="leitner-flip-hint">
            <svg className="leitner-flip-hint-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 11.5V6.5a1.5 1.5 0 0 1 3 0v4.25m0-.75a1.5 1.5 0 0 1 3 0v1.5m0-.75a1.5 1.5 0 0 1 3 0V14a5.5 5.5 0 0 1-5.5 5.5h-1.2a4.5 4.5 0 0 1-3.6-1.8l-2.1-2.8a1.35 1.35 0 0 1 2.02-1.78L9 14.2V11.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>برای دیدن معنی لمس کنید</span>
          </span>
        </div>

        <div className="leitner-flip-face leitner-flip-back">
          {isDetail ? <span className="leitner-flip-box is-detail-side">پشت کارت</span> : null}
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
          {isDetail ? (
            <span className="leitner-flip-hint">برای دیدن واژه لمس کنید</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
