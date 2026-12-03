import { GameText, GlassCard, VideoIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface StoryVideoCardProps {
  readonly onPlay: () => void;
}

export function StoryVideoCard({ onPlay }: StoryVideoCardProps) {
  return (
    <GlassCard tone="sky" interactive onClick={onPlay} aria-label="تماشای ویدیوی افتتاحیه">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '16px',
        }}
      >
        <ProfileIconBadge
          accent="var(--game-sky)"
          size={46}
          radius={14}
          backgroundMix={16}
          borderMix={35}
        >
          <VideoIcon style={{ width: '24px', height: '24px' }} />
        </ProfileIconBadge>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
          <GameText size={15} bold>
            داستان بازی (ویدیوی افتتاحیه)
          </GameText>
          <GameText size={12} lineHeight={18} color="var(--game-text-secondary)">
            تماشای مجدد سفر آغازین قهرمان از تهران تا لندن
          </GameText>
        </div>
      </div>
    </GlassCard>
  );
}
