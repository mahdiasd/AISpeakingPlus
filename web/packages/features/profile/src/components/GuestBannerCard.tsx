import { GameButton, GameText, GlassCard } from '@aispeaking/ui';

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
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'color-mix(in srgb, var(--game-violet) 18%, transparent)',
              border: '1px solid color-mix(in srgb, var(--game-violet) 40%, transparent)',
              color: 'var(--game-violet)',
            }}
          >
            ★
          </span>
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
