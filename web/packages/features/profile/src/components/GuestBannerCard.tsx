import { GameButton, GameText, StarIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface GuestBannerCardProps {
  readonly onLoginClick: () => void;
}

export function GuestBannerCard({ onLoginClick }: GuestBannerCardProps) {
  return (
    <ProfileCard tone="azure" aria-label="ذخیره پیشرفت">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ProfileIconBadge
            accent="var(--pf-azure-text)"
            size={38}
            radius={12}
            backgroundMix={16}
            borderMix={34}
          >
            <StarIcon style={{ width: '18px', height: '18px' }} />
          </ProfileIconBadge>
          <GameText size={15} bold>
            ذخیره همیشگی پیشرفت و مراحل
          </GameText>
        </div>

        <GameText size={13} lineHeight={20} color="var(--profile-text-secondary)">
          الان به‌عنوان مهمان تمرین می‌کنی. با ثبت شماره موبایل، تمام مراحل، ستاره‌ها و امتیازاتت
          همیشه ذخیره می‌ماند.
        </GameText>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <GameButton
            text="ورود یا ثبت‌نام رایگان"
            variant="primary"
            height={44}
            textSize={13}
            onClick={onLoginClick}
          />
        </div>
      </div>
    </ProfileCard>
  );
}
