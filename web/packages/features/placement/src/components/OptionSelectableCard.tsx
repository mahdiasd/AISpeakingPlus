import { memo } from 'react';

export interface OptionSelectableCardProps {
  readonly optionIndex: number;
  readonly optionText: string;
  readonly isSelected: boolean;
  readonly onSelect: (optionText: string) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const OptionSelectableCard = memo(function OptionSelectableCard({
  optionIndex,
  optionText,
  isSelected,
  onSelect,
}: OptionSelectableCardProps) {
  const label = OPTION_LABELS[optionIndex] ?? String(optionIndex + 1);

  return (
    <button
      type="button"
      dir="ltr"
      aria-pressed={isSelected}
      onClick={() => onSelect(optionText)}
      className={`placement-option-card${isSelected ? ' is-selected' : ''}`}
    >
      <span className="placement-option-badge" aria-hidden="true">
        {label}
      </span>
      <span className="placement-option-text">{optionText}</span>
    </button>
  );
});
