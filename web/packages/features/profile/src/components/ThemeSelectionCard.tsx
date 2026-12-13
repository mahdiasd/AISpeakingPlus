import type { ReactNode } from 'react';
import type { ThemeMode } from '@aispeaking/domain/models/userProfile';
import { GameText, MoonIcon, SunIcon, SystemThemeIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface ThemeSelectionCardProps {
  readonly currentThemeMode: ThemeMode;
  readonly onThemeSelected: (mode: ThemeMode) => void;
}

interface ThemeOption {
  readonly mode: ThemeMode;
  readonly label: string;
  readonly icon: ReactNode;
}

const ICON_STYLE = { width: '16px', height: '16px' } as const;

const OPTIONS: readonly ThemeOption[] = [
  { mode: 'system', label: 'سیستم', icon: <SystemThemeIcon style={ICON_STYLE} /> },
  { mode: 'dark', label: 'تاریک', icon: <MoonIcon style={ICON_STYLE} /> },
  { mode: 'light', label: 'روشن', icon: <SunIcon style={ICON_STYLE} /> },
];

export function ThemeSelectionCard({ currentThemeMode, onThemeSelected }: ThemeSelectionCardProps) {
  return (
    <ProfileCard aria-label="ظاهر برنامه">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <ProfileIconBadge accent="var(--pf-azure-text)" size={40} radius={16} backgroundMix={15} borderMix={30}>
          <SystemThemeIcon style={{ width: '20px', height: '20px' }} />
        </ProfileIconBadge>
        <div className="pf-stack" style={{ gap: '4px' }}>
          <GameText size={16} bold>
            ظاهر برنامه
          </GameText>
          <GameText size={13} color="var(--profile-text-secondary)">
            انتخاب حالت تیره، روشن یا هماهنگ با سیستم
          </GameText>
        </div>
      </div>

      <div role="radiogroup" aria-label="انتخاب تم برنامه" className="pf-segmented">
        {OPTIONS.map((option) => (
          <button
            key={option.mode}
            type="button"
            role="radio"
            aria-checked={currentThemeMode === option.mode}
            aria-label={option.label}
            onClick={() => onThemeSelected(option.mode)}
            className="pf-segment pf-pressable"
          >
            <span aria-hidden="true" style={{ display: 'inline-flex' }}>
              {option.icon}
            </span>
            <span>{option.label}</span>
          </button>
        ))}
      </div>
    </ProfileCard>
  );
}
