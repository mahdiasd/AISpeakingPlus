import { GameText, GlassCard, SupportIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SupportCardProps {
  readonly onClick: () => void;
}

export function SupportCard({ onClick }: SupportCardProps) {
  return (
    <GlassCard
      tone="slate"
      borderRadius={20}
      interactive
      onClick={onClick}
      aria-label="پشتیبانی و ارتباط با ما"
      style={{ height: '100%' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '16px',
        }}
      >
        <ProfileIconBadge
          accent="var(--game-blue)"
          size={42}
          radius={13}
          backgroundMix={14}
          borderMix={28}
        >
          <SupportIcon style={{ width: '21px', height: '21px' }} />
        </ProfileIconBadge>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
          <GameText size={15} bold>
            پشتیبانی و ارتباط با ما
          </GameText>
          <GameText size={12} lineHeight={18} color="var(--profile-text-secondary)">
            ارتباط سریع در تلگرام و روبیکا
          </GameText>
        </div>
      </div>
    </GlassCard>
  );
}
