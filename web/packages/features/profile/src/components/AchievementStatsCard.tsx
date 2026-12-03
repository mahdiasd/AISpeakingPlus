import type { CSSProperties, ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import {
  GameText,
  GemIcon,
  GlassCard,
  ProfileIcon,
  RoadmapIcon,
  StarIcon,
  toFaDigits,
} from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface AchievementStatsCardProps {
  readonly profile: DetailedUserProfile;
  readonly onLevelClick: () => void;
}

/** Shared base styling for the 2×2 stat tiles (static + interactive level tile). */
const tileBaseStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: '12px',
  minHeight: '98px',
  padding: '14px',
  borderRadius: '18px',
  background: 'var(--profile-tile-bg)',
  boxSizing: 'border-box',
};

interface StatTileProps {
  readonly title: string;
  readonly value: string;
  readonly icon: ReactNode;
  readonly accent: string;
}

function StatTile({ title, value, icon, accent }: StatTileProps) {
  return (
    <div style={{ ...tileBaseStyle, border: '1px solid var(--profile-tile-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <ProfileIconBadge accent={accent} size={36} radius={11} backgroundMix={12} borderMix={24}>
          {icon}
        </ProfileIconBadge>
        <GameText size={22} bold>
          {value}
        </GameText>
      </div>
      <GameText size={12} color="var(--profile-text-secondary)">
        {title}
      </GameText>
    </div>
  );
}

export function AchievementStatsCard({ profile, onLevelClick }: AchievementStatsCardProps) {
  const level = profile.languageLevel.trim().length > 0 ? profile.languageLevel : 'A1';

  return (
    <GlassCard as="section" tone="slate" borderRadius={24} style={{ padding: '18px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <RoadmapIcon style={{ width: '18px', height: '18px', color: 'var(--game-blue)' }} aria-hidden="true" />
          <GameText size={15} bold>
            آمار و پیشرفت یادگیری
          </GameText>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '10px',
          }}
        >
          <StatTile
            title="ستاره‌های دریافتی"
            value={toFaDigits(profile.totalStars)}
            accent="var(--game-gold)"
            icon={<StarIcon style={{ width: '18px', height: '18px' }} />}
          />
          <StatTile
            title="امتیاز کل"
            value={toFaDigits(profile.score)}
            accent="var(--game-blue)"
            icon={<GemIcon style={{ width: '18px', height: '18px' }} />}
          />

          <button
            type="button"
            aria-label="تغییر سطح زبان انگلیسی"
            onClick={onLevelClick}
            className="profile-focusable ai-pressable ai-pressable-hover"
            style={{
              ...tileBaseStyle,
              border: '1px solid color-mix(in srgb, var(--game-blue) 34%, transparent)',
              cursor: 'pointer',
              textAlign: 'start',
              font: 'inherit',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <ProfileIconBadge accent="var(--game-blue)" size={36} radius={11} backgroundMix={14} borderMix={28}>
                <ProfileIcon style={{ width: '18px', height: '18px' }} />
              </ProfileIconBadge>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '10px',
                  background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 28%, transparent)',
                }}
              >
                <GameText size={11} bold color="var(--game-blue)">
                  تغییر
                </GameText>
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <GameText size={12} color="var(--profile-text-secondary)">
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
            accent="var(--game-blue)"
            icon={<RoadmapIcon style={{ width: '18px', height: '18px' }} />}
          />
        </div>
      </div>
    </GlassCard>
  );
}
