import type { ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import {
  GameText,
  GemIcon,
  GlassPanel,
  ProfileIcon,
  RoadmapIcon,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';

export interface AchievementStatsCardProps {
  readonly profile: DetailedUserProfile;
  readonly onLevelClick: () => void;
}

interface StatTileProps {
  readonly title: string;
  readonly value: string;
  readonly icon: ReactNode;
  readonly accent: string;
}

function StatTile({ title, value, icon, accent }: StatTileProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '12px',
        minHeight: '104px',
        padding: '14px',
        borderRadius: '20px',
        background: 'var(--game-panel)',
        border: '1px solid var(--game-stroke)',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '38px',
            height: '38px',
            borderRadius: '12px',
            background: `color-mix(in srgb, ${accent} 15%, transparent)`,
            border: `1px solid color-mix(in srgb, ${accent} 32%, transparent)`,
            color: accent,
          }}
        >
          {icon}
        </span>
        <GameText size={22} bold>
          {value}
        </GameText>
      </div>
      <GameText size={12} color="var(--game-text-secondary)">
        {title}
      </GameText>
    </div>
  );
}

export function AchievementStatsCard({ profile, onLevelClick }: AchievementStatsCardProps) {
  const level = profile.languageLevel.trim().length > 0 ? profile.languageLevel : 'A1';

  return (
    <GlassPanel variant="solid" borderRadius={26} style={{ padding: '18px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <RoadmapIcon style={{ width: '18px', height: '18px' }} aria-hidden="true" />
          <GameText size={16} bold>
            آمار و پیشرفت یادگیری
          </GameText>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '12px',
          }}
        >
          <StatTile
            title="ستاره‌های دریافتی"
            value={toFaDigits(profile.totalStars)}
            accent="var(--game-gold)"
            icon={<StarIcon style={{ width: '20px', height: '20px' }} />}
          />
          <StatTile
            title="امتیاز کل"
            value={toFaDigits(profile.score)}
            accent="var(--game-blue)"
            icon={<GemIcon style={{ width: '20px', height: '20px' }} />}
          />

          <button
            type="button"
            aria-label="تغییر سطح زبان انگلیسی"
            onClick={onLevelClick}
            className="ai-pressable ai-pressable-hover"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              minHeight: '104px',
              padding: '14px',
              borderRadius: '20px',
              background: 'var(--game-panel)',
              border: '1px solid color-mix(in srgb, var(--game-violet) 32%, transparent)',
              cursor: 'pointer',
              textAlign: 'start',
              font: 'inherit',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  background: 'color-mix(in srgb, var(--game-violet) 15%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-violet) 32%, transparent)',
                  color: 'var(--game-violet)',
                }}
              >
                <ProfileIcon style={{ width: '20px', height: '20px' }} />
              </span>
              <span
                style={{
                  padding: '5px 9px',
                  borderRadius: '10px',
                  background: 'color-mix(in srgb, var(--game-violet) 16%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-violet) 32%, transparent)',
                }}
              >
                <GameText size={11} bold color="var(--game-text-secondary)">
                  تغییر
                </GameText>
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <GameText size={12} color="var(--game-text-secondary)">
                سطح زبان انگلیسی
              </GameText>
              <GameText size={19} bold latin>
                {level}
              </GameText>
            </div>
          </button>

          <StatTile
            title="مراحل تمام‌شده"
            value={toFaDigits(profile.completedStagesCount)}
            accent="var(--game-green)"
            icon={<RoadmapIcon style={{ width: '20px', height: '20px' }} />}
          />
        </div>
      </div>
    </GlassPanel>
  );
}
