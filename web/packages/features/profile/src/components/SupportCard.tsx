import { GameText, GlassCard, SupportIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SupportCardProps {
  readonly onClick: () => void;
}

export function SupportCard({ onClick }: SupportCardProps) {
  return (
    <GlassCard tone="slate" interactive onClick={onClick} aria-label="پشتیبانی و ارتباط با ما">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '18px',
        }}
      >
        <ProfileIconBadge
          accent="var(--game-blue)"
          size={44}
          radius={14}
          backgroundMix={14}
          borderMix={28}
        >
          <SupportIcon style={{ width: '24px', height: '24px' }} />
        </ProfileIconBadge>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          <GameText size={15} bold>
            پشتیبانی و ارتباط با ما
          </GameText>
          <GameText size={12} color="var(--game-text-secondary)">
            ارتباط سریع در تلگرام و روبیکا
          </GameText>
        </div>
      </div>
    </GlassCard>
  );
}
