import type { ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { GameText, GlassCard, PlacementIcon } from '@aispeaking/ui';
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
    <GlassCard tone="blue" borderRadius={22} interactive onClick={onClick} aria-label="آزمون تعیین سطح انگلیسی">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          padding: '16px 18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <ProfileIconBadge
            accent="var(--game-blue)"
            size={44}
            radius={14}
            backgroundMix={16}
            borderMix={32}
          >
            <PlacementIcon style={{ width: '22px', height: '22px' }} />
          </ProfileIconBadge>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <GameText size={15} bold>
                آزمون تعیین سطح انگلیسی
              </GameText>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '8px',
                  background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 26%, transparent)',
                }}
              >
                <GameText size={11} bold color="var(--game-blue)">
                  رایگان
                </GameText>
              </span>
            </div>
            <GameText size={12} color="var(--profile-text-secondary)">
              {subtitle}
            </GameText>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
