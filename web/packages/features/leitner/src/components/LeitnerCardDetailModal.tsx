import { useEffect, useState } from 'react';
import {
  ClockIcon,
  CloseIcon,
  RefreshIcon,
  TrashIcon,
  toFaDigits,
} from '@aispeaking/ui';
import { isLeitnerCardDue, type LeitnerCard } from '@aispeaking/domain/models/leitner';
import { formatLeitnerDueLabel, leitnerBoxLabel } from '../LeitnerContract.js';
import { LeitnerFlipCard } from './LeitnerFlipCard.js';

export interface LeitnerCardDetailModalProps {
  readonly card: LeitnerCard;
  readonly isDeleting: boolean;
  readonly onClose: () => void;
  readonly onDelete: (cardId: string) => void;
}

/**
 * Focused card inspection over a blurred scrim: tap-to-flip front/back, box badge,
 * next-review label, audio playback and delete action.
 */
export function LeitnerCardDetailModal({
  card,
  isDeleting,
  onClose,
  onDelete,
}: LeitnerCardDetailModalProps) {
  const [revealed, setRevealed] = useState(false);

  // Reset the flip whenever a different card is inspected.
  useEffect(() => {
    setRevealed(false);
  }, [card.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const isDue = isLeitnerCardDue(card);

  return (
    <div
      className="leitner-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="جزئیات کارت"
      data-testid="leitner-detail-modal"
    >
      <div
        className="leitner-modal-scrim ai-modal-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="leitner-modal-panel ai-modal-card ai-glass-surface">
        <div className="leitner-modal-topbar">
          <button
            type="button"
            className="leitner-icon-btn leitner-modal-icon-btn ai-glass-surface ai-pressable ai-pressable-hover"
            aria-label="بستن جزئیات کارت"
            onClick={onClose}
          >
            <CloseIcon className="leitner-icon" />
          </button>

          <span className="leitner-modal-box-pill">{leitnerBoxLabel(card.boxNumber)}</span>

          <button
            type="button"
            className="leitner-icon-btn leitner-modal-delete-btn ai-pressable ai-pressable-hover"
            aria-label="حذف کارت"
            disabled={isDeleting}
            onClick={() => onDelete(card.id)}
          >
            <TrashIcon className="leitner-icon" />
          </button>
        </div>

        <LeitnerFlipCard
          card={card}
          revealed={revealed}
          onToggleReveal={() => setRevealed((value) => !value)}
        />

        <div className="leitner-modal-status-bar">
          <span className={`leitner-modal-due${isDue ? ' is-due' : ''}`}>
            <ClockIcon className="leitner-tile-cal-icon" />
            <span>{formatLeitnerDueLabel(card.nextReviewAt)}</span>
          </span>
          <span className="leitner-modal-reviews">
            <RefreshIcon className="leitner-tile-cal-icon" />
            <span>{`تعداد مرور: ${toFaDigits(card.reviewCount)}`}</span>
          </span>
        </div>

        <button
          type="button"
          className="leitner-modal-flip-btn ai-pressable ai-pressable-hover"
          onClick={() => setRevealed((value) => !value)}
        >
          <svg className="leitner-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="5" width="7" height="14" rx="1.8" stroke="currentColor" strokeWidth="1.8" />
            <rect x="13" y="5" width="7" height="14" rx="1.8" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          <span>{revealed ? 'نمایش روی کارت' : 'نمایش معنی و مثال'}</span>
        </button>
      </div>
    </div>
  );
}
