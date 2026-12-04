import { memo } from 'react';
import type { LanguageLevel, PlacementQuestion } from '@aispeaking/domain/models/placement';
import { GameText } from '@aispeaking/ui';
import { OptionSelectableCard } from './OptionSelectableCard.js';

export interface QuestionSlideCardProps {
  readonly questionIndex: number;
  readonly question: PlacementQuestion;
  readonly selectedOption: string | undefined;
  readonly onOptionSelected: (option: string) => void;
}

const LEVEL_BADGE_STYLES: Readonly<Record<LanguageLevel, { color: string; bg: string }>> = {
  A1: { color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' },
  A2: { color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.14)' },
  B1: { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.14)' },
  B2: { color: '#6366f1', bg: 'rgba(99, 102, 241, 0.14)' },
  C1: { color: '#a855f7', bg: 'rgba(168, 85, 247, 0.14)' },
  C2: { color: '#a855f7', bg: 'rgba(168, 85, 247, 0.14)' },
};

export const QuestionSlideCard = memo(function QuestionSlideCard({
  questionIndex,
  question,
  selectedOption,
  onOptionSelected,
}: QuestionSlideCardProps) {
  const badgeStyle = LEVEL_BADGE_STYLES[question.level];

  return (
    <div className="placement-slide-scroll">
      <div className="placement-question-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <span
            style={{
              padding: '4px 12px',
              borderRadius: '9999px',
              background: badgeStyle.bg,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <GameText size={12} bold color={badgeStyle.color}>
              {`سطح ${question.level}`}
            </GameText>
          </span>

          <GameText size={12} color="var(--pt-text-secondary)">
            {`سوال ${questionIndex + 1}`}
          </GameText>
        </div>

        <p dir="ltr" className="placement-question-prompt">
          {question.questionText}
        </p>
      </div>

      <GameText size={13} color="var(--pt-text-secondary)" style={{ paddingInline: '4px' }}>
        گزینه مناسب را انتخاب کنید:
      </GameText>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {question.options.map((option, index) => (
          <OptionSelectableCard
            key={`${question.id}-${option}`}
            optionIndex={index}
            optionText={option}
            isSelected={selectedOption === option}
            onSelect={onOptionSelected}
          />
        ))}
      </div>
    </div>
  );
});
