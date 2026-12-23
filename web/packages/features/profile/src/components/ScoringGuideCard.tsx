import { GameText, StarIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface ScoringGuideCardProps {
  readonly onClick: () => void;
}

export function ScoringGuideCard({ onClick }: ScoringGuideCardProps) {
  return (
    <ProfileCard row onClick={onClick} aria-label="راهنمای امتیازدهی و ستاره‌ها">
      <ProfileIconBadge accent="var(--game-gold)" size={40} radius={16} backgroundMix={15} borderMix={30}>
        <StarIcon style={{ width: '20px', height: '20px' }} />
      </ProfileIconBadge>
      <div className="pf-stack" style={{ flex: 1, gap: '4px' }}>
        <GameText size={16} bold>
          راهنمای امتیازدهی و ستاره‌ها
        </GameText>
        <GameText size={13} lineHeight={20} color="var(--profile-text-secondary)">
          نحوه محاسبه امتیاز و گرفتن ۳ ستاره
        </GameText>
      </div>
    </ProfileCard>
  );
}
