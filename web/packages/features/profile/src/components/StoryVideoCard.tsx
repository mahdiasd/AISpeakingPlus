import { GameText, VideoIcon } from '@aispeaking/ui';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface StoryVideoCardProps {
  readonly onPlay: () => void;
}

export function StoryVideoCard({ onPlay }: StoryVideoCardProps) {
  return (
    <ProfileCard row onClick={onPlay} aria-label="تماشای ویدیوی افتتاحیه">
      <ProfileIconBadge accent="var(--pf-azure-text)" size={40} radius={16} backgroundMix={15} borderMix={30}>
        <VideoIcon style={{ width: '20px', height: '20px' }} />
      </ProfileIconBadge>
      <div className="pf-stack" style={{ flex: 1, gap: '4px' }}>
        <GameText size={16} bold>
          داستان بازی (ویدیوی افتتاحیه)
        </GameText>
        <GameText size={13} lineHeight={20} color="var(--profile-text-secondary)">
          تماشای مجدد سفر آغازین قهرمان از تهران تا لندن
        </GameText>
      </div>
    </ProfileCard>
  );
}
