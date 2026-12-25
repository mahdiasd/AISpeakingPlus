import { toFaDigits } from '@aispeaking/ui';
import type { LeitnerFilter, LeitnerFilterTab } from '../LeitnerContract.js';

export interface LeitnerBoxTabsProps {
  readonly tabs: readonly LeitnerFilterTab[];
  readonly active: LeitnerFilter;
  readonly onSelect: (filter: LeitnerFilter) => void;
}

/**
 * Horizontally scrollable box filter tabs (`آماده مرور`, `جعبه 1`..`جعبه 5`)
 * with live per-box counts.
 */
export function LeitnerBoxTabs({ tabs, active, onSelect }: LeitnerBoxTabsProps) {
  return (
    <div className="leitner-tabs" role="tablist" aria-label="فیلتر جعبه‌ها" data-guide-target="leitner_tabs">
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={String(tab.key)}
            type="button"
            role="tab"
            aria-selected={selected}
            data-testid={`leitner-tab-${String(tab.key)}`}
            className={`leitner-tab ai-pressable ai-pressable-hover${selected ? ' is-active' : ''}`}
            onClick={() => onSelect(tab.key)}
          >
            <span className="leitner-tab-label">{tab.label}</span>
            <span className="leitner-tab-count">{toFaDigits(tab.count)}</span>
          </button>
        );
      })}
    </div>
  );
}
