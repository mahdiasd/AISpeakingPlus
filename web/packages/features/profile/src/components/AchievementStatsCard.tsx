import type { ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { GameText, GemIcon, ProfileIcon, RoadmapIcon, StarIcon, toFaDigits } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface AchievementStatsCardProps {
  readonly profile: DetailedUserProfile;
  readonly onLevelClick: () => void;
}

const ICON_STYLE = { width: '18px', height: '18px' } as const;

interface StatTileProps {
  readonly title: string;
  readonly value: string;
  readonly icon: ReactNode;
  readonly accent: string;
}

function StatTile({ title, value, icon, accent }: StatTileProps) {
  return (
    <div className="pf-tile">
      <div className="pf-row-between">
        <ProfileIconBadge accent={accent} size={36} radius={14} backgroundMix={15} borderMix={30}>
          {icon}
        </ProfileIconBadge>
        <GameText size={24} bold>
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
    <ProfileCard aria-label="آمار و پیشرفت یادگیری">
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <RoadmapIcon style={{ width: '18px', height: '18px', color: 'var(--pf-azure-text)' }} aria-hidden="true" />
        <GameText size={16} bold>
          آمار و پیشرفت یادگیری
        </GameText>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
        <StatTile
          title="ستاره‌های دریافتی"
          value={toFaDigits(profile.totalStars)}
          accent="var(--pf-amber)"
          icon={<StarIcon style={ICON_STYLE} />}
        />
        <StatTile
          title="امتیاز کل"
          value={toFaDigits(profile.score)}
          accent="var(--pf-azure-text)"
          icon={<GemIcon style={ICON_STYLE} />}
        />

        <button
          type="button"
          aria-label="تغییر سطح زبان انگلیسی"
          onClick={onLevelClick}
          className="pf-tile pf-tile--accent pf-pressable profile-focusable"
        >
          <div className="pf-row-between">
            <ProfileIconBadge accent="var(--pf-azure-text)" size={36} radius={14} backgroundMix={15} borderMix={30}>
              <ProfileIcon style={ICON_STYLE} />
            </ProfileIconBadge>
            <span className="pf-chip pf-chip--azure" style={{ padding: '2px 8px', fontSize: '12px' }}>
              تغییر
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px' }}>
            <GameText size={12} color="var(--profile-text-secondary)">
              سطح زبان
            </GameText>
            <GameText size={18} bold latin>
              {level}
            </GameText>
          </div>
        </button>

        <StatTile
          title="مراحل تمام‌شده"
          value={toFaDigits(profile.completedStagesCount)}
          accent="var(--pf-cyan)"
          icon={<RoadmapIcon style={ICON_STYLE} />}
        />
      </div>
    </ProfileCard>
  );
}
