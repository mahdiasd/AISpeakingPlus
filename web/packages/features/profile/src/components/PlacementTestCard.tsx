import type { ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { GameText, PlacementIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface PlacementTestCardProps {
  readonly profile: DetailedUserProfile;
  readonly onClick: () => void;
}

export function PlacementTestCard({ profile, onClick }: PlacementTestCardProps) {
  const hasLevel = profile.languageLevel.trim().length > 0;
  const subtitle: ReactNode = hasLevel ? (
    <>
      {'سطح ثبت‌شده: '}
      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
        {profile.languageLevel}
      </span>
      {' • برای ارتقا دوباره آزمون بده'}
    </>
  ) : (
    'سطح تسلط زبان انگلیسیت رو در ۵ دقیقه دقیق بسنج'
  );

  return (
    <ProfileCard tone="azure" row onClick={onClick} aria-label="آزمون تعیین سطح انگلیسی">
      <ProfileIconBadge accent="var(--pf-azure-text)" size={44} radius={16} backgroundMix={20} borderMix={35}>
        <PlacementIcon style={{ width: '22px', height: '22px' }} />
      </ProfileIconBadge>
      <div className="pf-stack" style={{ flex: 1, gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <GameText size={16} bold>
            آزمون تعیین سطح انگلیسی
          </GameText>
          <span className="pf-chip pf-chip--azure" style={{ padding: '2px 8px', fontSize: '12px' }}>
            رایگان
          </span>
        </div>
        <GameText size={13} lineHeight={20} color="var(--profile-text-secondary)">
          {subtitle}
        </GameText>
      </div>
    </ProfileCard>
  );
}
