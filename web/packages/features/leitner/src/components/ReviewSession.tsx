import type { CSSProperties } from 'react';
import { CloseIcon, GameButton, GameText, toFaDigits } from '@aispeaking/ui';
import type { LeitnerCard } from '@aispeaking/domain/models/leitner';
import { LeitnerFlipCard } from './LeitnerFlipCard.js';

export interface ReviewSessionProps {
  readonly cards: readonly LeitnerCard[];
  readonly index: number;
  readonly revealed: boolean;
  readonly promoted: number;
  readonly demoted: number;
  readonly finished: boolean;
  readonly isBusy: boolean;
  readonly onFlip: () => void;
  readonly onAnswer: (remembered: boolean) => void;
  readonly onClose: () => void;
}

const MAX_OFFSET = 2;

/**
 * Immersive full-screen review dialog with a 3D coverflow pager and the two
 * review actions (`بلدم` / `بلد نیستم`), ending on a celebratory summary screen.
 */
export function ReviewSession({
  cards,
  index,
  revealed,
  promoted,
  demoted,
  finished,
  isBusy,
  onFlip,
  onAnswer,
  onClose,
}: ReviewSessionProps) {
  const total = cards.length;

  return (
    <div
      className="leitner-review"
      role="dialog"
      aria-modal="true"
      aria-label="جلسه مرور فلش‌کارت"
      data-testid="leitner-review-session"
    >
      <div className="leitner-review-scrim ai-modal-backdrop" onClick={onClose} />

      <header className="leitner-review-topbar">
        <button
          type="button"
          className="leitner-icon-btn ai-glass-surface ai-pressable ai-pressable-hover"
          aria-label="بستن مرور"
          onClick={onClose}
        >
          <CloseIcon className="leitner-icon" />
        </button>

        <div className="leitner-review-progress">
          {finished ? (
            <GameText size={13} bold>
              پایان مرور
            </GameText>
          ) : (
            <GameText size={13} bold>
              {`کارت ${toFaDigits(index + 1)} از ${toFaDigits(total)}`}
            </GameText>
          )}
        </div>

        <div className="leitner-review-score" aria-label="خلاصه مرور">
          <span className="leitner-review-score-item is-ok">{toFaDigits(promoted)}</span>
          <span className="leitner-review-score-item is-bad">{toFaDigits(demoted)}</span>
        </div>
      </header>

      {finished ? (
        <div className="leitner-review-summary">
          <span className="leitner-review-summary-emoji" aria-hidden="true">
            🎉
          </span>
          <GameText size={18} lineHeight={28} bold align="center">
            تبریک! مرور امروز تمام شد
          </GameText>
          <GameText size={13} lineHeight={22} color="var(--game-text-secondary)" align="center">
            {`${toFaDigits(promoted)} کارت به جعبه بالاتر رفت و ${toFaDigits(demoted)} کارت یک پله به عقب برگشت.`}
          </GameText>
          <GameButton text="بازگشت به جعبه" onClick={onClose} style={{ minWidth: '240px' }} />
        </div>
      ) : (
        <>
          <div className="leitner-coverflow" role="group" aria-label="کارت‌های مرور">
            {cards.map((card, cardIndex) => {
              const offset = cardIndex - index;
              if (Math.abs(offset) > MAX_OFFSET) return null;
              const clamped = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, offset));
              const distance = Math.abs(clamped);
              const isActive = offset === 0;

              const style: CSSProperties = {
                transform: `translate(-50%, -50%) translateX(${clamped * -54}%) translateZ(${-distance * 120}px) rotateY(${clamped * -30}deg) scale(${1 - distance * 0.14})`,
                opacity: 1 - distance * 0.42,
                zIndex: 10 - distance,
                pointerEvents: isActive ? 'auto' : 'none',
              };

              return (
                <div
                  key={card.id}
                  className={`leitner-cf-card${isActive ? ' is-active' : ''}`}
                  style={style}
                  aria-hidden={!isActive}
                >
                  {isActive ? (
                    <LeitnerFlipCard
                      card={card}
                      revealed={revealed}
                      onToggleReveal={onFlip}
                      variant="review"
                    />
                  ) : (
                    <div className="leitner-cf-preview">
                      <div className="leitner-cf-preview-word" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        {card.headword}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="leitner-review-actions">
            <GameButton
              text="بلد نیستم"
              variant="danger"
              disabled={isBusy}
              onClick={() => onAnswer(false)}
              style={{ flex: '1 1 0', maxWidth: '220px' }}
            />
            <GameButton
              text="بلدم"
              variant="primary"
              disabled={isBusy}
              onClick={() => onAnswer(true)}
              style={{ flex: '1 1 0', maxWidth: '220px' }}
            />
          </div>
        </>
      )}
    </div>
  );
}
