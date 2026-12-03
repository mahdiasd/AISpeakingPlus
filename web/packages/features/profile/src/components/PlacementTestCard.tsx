import type { ReactNode } from 'react';
import type { DetailedUserProfile } from '@aispeaking/domain/models/userProfile';
import { GameText, GlassCard, PlacementIcon } from '@aispeaking/ui';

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
    <GlassCard tone="blue" interactive onClick={onClick} aria-label="آزمون تعیین سطح انگلیسی">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          padding: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--game-sky) 0%, var(--game-violet) 100%)',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <PlacementIcon style={{ width: '24px', height: '24px' }} />
          </span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <GameText size={15} bold>
                آزمون تعیین سطح انگلیسی
              </GameText>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  background: 'color-mix(in srgb, var(--game-sky) 16%, transparent)',
                }}
              >
                <GameText size={10} bold color="var(--game-sky)">
                  رایگان
                </GameText>
              </span>
            </div>
            <GameText size={12} color="var(--game-text-secondary)">
              {subtitle}
            </GameText>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
