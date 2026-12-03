import { GameButton, GameText, GlassCard } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface GuestBannerCardProps {
  readonly onLoginClick: () => void;
}

export function GuestBannerCard({ onLoginClick }: GuestBannerCardProps) {
  return (
    <GlassCard tone="violet" interactive aria-label="ذخیره پیشرفت">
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
            radius={10}
            backgroundMix={18}
            borderMix={40}
          >
            ★
          </ProfileIconBadge>
          <GameText size={15} bold>
            ذخیره همیشگی پیشرفت و مراحل
          </GameText>
        </div>

        <GameText size={12} lineHeight={18} color="var(--game-text-secondary)">
          الان داری به‌عنوان مهمان تمرین می‌کنی! اگه شماره موبایلت رو ثبت کنی، تمام مراحل، ستاره‌ها و
          امتیازاتت همیشه امن ذخیره میشن و پاک نمیشن.
        </GameText>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <GameButton
            text="ورود یا ثبت‌نام رایگان"
            variant="primary"
            height={42}
            textSize={13}
            onClick={onLoginClick}
          />
        </div>
      </div>
    </GlassCard>
  );
}
