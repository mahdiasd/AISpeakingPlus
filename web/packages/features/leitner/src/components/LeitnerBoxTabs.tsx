import { toFaDigits } from '@aispeaking/ui';
import type { LeitnerFilter, LeitnerFilterTab } from '../LeitnerContract.js';

export interface LeitnerBoxTabsProps {
  readonly tabs: readonly LeitnerFilterTab[];
  readonly active: LeitnerFilter;
  readonly onSelect: (filter: LeitnerFilter) => void;
}

/**
 * Horizontally scrollable box filter tabs (`همه`, `آماده مرور`, `جعبه ۱`..`جعبه ۵`)
 * with live per-box counts.
 */
export function LeitnerBoxTabs({ tabs, active, onSelect }: LeitnerBoxTabsProps) {
  return (
    <div className="leitner-tabs" role="tablist" aria-label="فیلتر جعبه‌ها">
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
            <span
              dir="ltr"
              className="leitner-tab-count"
              style={{ unicodeBidi: 'isolate' }}
            >
              {toFaDigits(tab.count)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
