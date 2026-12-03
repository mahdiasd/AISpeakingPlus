import { GameText, GlassCard, VideoIcon } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface StoryVideoCardProps {
  readonly onPlay: () => void;
}

export function StoryVideoCard({ onPlay }: StoryVideoCardProps) {
  return (
    <GlassCard
      tone="slate"
      borderRadius={20}
      interactive
      onClick={onPlay}
      aria-label="تماشای ویدیوی افتتاحیه"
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
          <VideoIcon style={{ width: '21px', height: '21px' }} />
        </ProfileIconBadge>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
          <GameText size={15} bold>
            داستان بازی (ویدیوی افتتاحیه)
          </GameText>
          <GameText size={12} lineHeight={18} color="var(--profile-text-secondary)">
            تماشای مجدد سفر آغازین قهرمان از تهران تا لندن
          </GameText>
        </div>
      </div>
    </GlassCard>
  );
}
