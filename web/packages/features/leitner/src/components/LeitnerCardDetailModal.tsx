import { useEffect, useState } from 'react';
import {
  CalendarIcon,
  CloseIcon,
  GameButton,
  GameText,
  TrashIcon,
  toFaDigits,
} from '@aispeaking/ui';
import type { LeitnerCard } from '@aispeaking/domain/models/leitner';
import { formatLeitnerDueLabel } from '../LeitnerContract.js';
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
            className="leitner-icon-btn ai-glass-surface ai-pressable ai-pressable-hover"
            aria-label="بستن جزئیات کارت"
            onClick={onClose}
          >
            <CloseIcon className="leitner-icon" />
          </button>
        </div>

        <LeitnerFlipCard
          card={card}
          revealed={revealed}
          onToggleReveal={() => setRevealed((value) => !value)}
        />

        <div className="leitner-modal-meta">
          <span className="leitner-modal-due">
            <CalendarIcon className="leitner-tile-cal-icon" />
            {formatLeitnerDueLabel(card.nextReviewAt)}
          </span>
        </div>

        <GameButton
          text="حذف کارت"
          variant="danger"
          fullWidth
          loading={isDeleting}
          icon={<TrashIcon className="leitner-btn-icon" />}
          onClick={() => onDelete(card.id)}
        />

        <GameText size={11} lineHeight={16} color="var(--game-text-muted)" align="center">
          {`تعداد مرور: ${toFaDigits(card.reviewCount)}`}
        </GameText>
      </div>
    </div>
  );
}
