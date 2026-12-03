import type { ThemeMode } from '@aispeaking/domain/models/userProfile';
import {
  GameText,
  GlassCard,
  MoonIcon,
  SunIcon,
  SystemThemeIcon,
} from '@aispeaking/ui';
import type { ReactNode } from 'react';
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

const OPTIONS: readonly ThemeOption[] = [
  { mode: 'system', label: 'سیستم', icon: <SystemThemeIcon style={{ width: '16px', height: '16px' }} /> },
  { mode: 'dark', label: 'تاریک', icon: <MoonIcon style={{ width: '16px', height: '16px' }} /> },
  { mode: 'light', label: 'روشن', icon: <SunIcon style={{ width: '16px', height: '16px' }} /> },
];

export function ThemeSelectionCard({ currentThemeMode, onThemeSelected }: ThemeSelectionCardProps) {
  return (
    <GlassCard as="section" tone="slate" borderRadius={26} style={{ padding: '18px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ProfileIconBadge
            accent="var(--game-blue)"
            size={40}
            radius={13}
            backgroundMix={14}
            borderMix={30}
          >
            <SystemThemeIcon style={{ width: '20px', height: '20px' }} />
          </ProfileIconBadge>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
            <GameText size={16} bold>
              ظاهر برنامه
            </GameText>
            <GameText size={12} color="var(--game-text-secondary)">
              انتخاب حالت تیره، روشن یا هماهنگ با سیستم
            </GameText>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="ظاهر برنامه"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '4px',
            padding: '4px',
            borderRadius: '16px',
            background: 'var(--game-ink-soft)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          {OPTIONS.map((option) => {
            const isSelected = currentThemeMode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={option.label}
                onClick={() => onThemeSelected(option.mode)}
                className="ai-pressable ai-pressable-hover"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  height: '44px',
                  borderRadius: '12px',
                  border: `1px solid ${isSelected ? 'var(--game-stroke-strong)' : 'transparent'}`,
                  background: isSelected ? 'var(--game-panel-raised)' : 'transparent',
                  color: isSelected ? 'var(--game-blue)' : 'var(--game-text-secondary)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {option.icon}
                <GameText size={13} bold={isSelected} color="currentColor">
                  {option.label}
                </GameText>
              </button>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}
