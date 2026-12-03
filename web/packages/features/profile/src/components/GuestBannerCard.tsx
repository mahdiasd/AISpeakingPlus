import { GameButton, GameText, GlassCard, StarIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface GuestBannerCardProps {
  readonly onLoginClick: () => void;
}

export function GuestBannerCard({ onLoginClick }: GuestBannerCardProps) {
  return (
    <GlassCard as="section" tone="violet" borderRadius={24} aria-label="ذخیره پیشرفت">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ProfileIconBadge
            accent="var(--game-violet)"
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
    </GlassCard>
  );
}
