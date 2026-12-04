import { memo, useEffect } from 'react';
import type { QuestionReviewItem } from '@aispeaking/domain/models/placement';
import { GameButton, GameText } from '@aispeaking/ui';

export interface QuestionReviewDialogProps {
  readonly visible: boolean;
  readonly reviewItems: readonly QuestionReviewItem[];
  readonly onDismiss: () => void;
}

interface QuestionReviewCardProps {
  readonly index: number;
  readonly item: QuestionReviewItem;
}

const QuestionReviewCard = memo(function QuestionReviewCard({
  index,
  item,
}: QuestionReviewCardProps) {
  const statusBg = item.isCorrect ? 'var(--pt-review-correct-bg)' : 'var(--pt-review-wrong-bg)';
  const statusText = item.isCorrect ? 'پاسخ صحیح' : 'پاسخ اشتباه';
  const statusColor = item.isCorrect ? '#10b981' : '#ef4444';

  return (
    <article className="placement-review-item">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <GameText size={13} bold color="var(--pt-text-secondary)">
          {`سوال ${index + 1} (${item.level})`}
        </GameText>

        <span
          style={{
            padding: '3px 10px',
            borderRadius: '9999px',
            background: statusBg,
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          <GameText size={11} bold color={statusColor}>
            {statusText}
          </GameText>
        </span>
      </div>

      <p
        dir="ltr"
        style={{
          margin: 0,
          fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          fontSize: '15px',
          lineHeight: '22px',
          fontWeight: 500,
          color: 'var(--pt-text-primary)',
          unicodeBidi: 'isolate',
        }}
      >
        {item.questionText}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <GameText size={12} color="var(--pt-text-secondary)">
            پاسخ شما:
          </GameText>
          <span
            dir="ltr"
            style={{
              fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              fontSize: '13px',
              fontWeight: 600,
              color: statusColor,
              unicodeBidi: 'isolate',
            }}
          >
            {item.selectedOption ?? '(پاسخ نداده‌اید)'}
          </span>
        </div>

        {item.isCorrect ? null : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <GameText size={12} color="var(--pt-text-secondary)">
              گزینه صحیح:
            </GameText>
            <span
              dir="ltr"
              style={{
                fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
                fontSize: '13px',
                fontWeight: 700,
                color: '#10b981',
                unicodeBidi: 'isolate',
              }}
            >
              {item.correctOption}
            </span>
          </div>
        )}
      </div>
    </article>
  );
});

export function QuestionReviewDialog({
  visible,
  reviewItems,
  onDismiss,
}: QuestionReviewDialogProps) {
  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, onDismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مرور پاسخ‌های آزمون"
      dir="rtl"
      className="placement-review-overlay"
    >
      <div className="placement-review-inner">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 0',
            marginBottom: '8px',
            gap: '12px',
          }}
        >
          <GameText size={18} bold color="var(--pt-text-primary)">
            مرور پاسخ‌های آزمون
          </GameText>

          <GameButton text="بستن" variant="glass" onClick={onDismiss} />
        </div>

        <div className="placement-review-list">
          {reviewItems.map((item, index) => (
            <QuestionReviewCard key={item.questionId} index={index} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
