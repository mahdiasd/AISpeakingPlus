import { GameText, SupportIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SupportCardProps {
  readonly onClick: () => void;
}

export function SupportCard({ onClick }: SupportCardProps) {
  return (
    <ProfileCard row onClick={onClick} aria-label="پشتیبانی و ارتباط با ما">
      <ProfileIconBadge accent="var(--pf-azure-text)" size={40} radius={16} backgroundMix={15} borderMix={30}>
        <SupportIcon style={{ width: '20px', height: '20px' }} />
      </ProfileIconBadge>
      <div className="pf-stack" style={{ flex: 1, gap: '4px' }}>
        <GameText size={16} bold>
          پشتیبانی و ارتباط با ما
        </GameText>
        <GameText size={13} lineHeight={20} color="var(--profile-text-secondary)">
          ارتباط سریع در تلگرام، روبیکا و اینستاگرام
        </GameText>
      </div>
    </ProfileCard>
  );
}
