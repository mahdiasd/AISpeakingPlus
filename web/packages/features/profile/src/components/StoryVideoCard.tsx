import { GameText, GlassCard, VideoIcon } from '@aispeaking/ui';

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
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            background: 'color-mix(in srgb, var(--game-sky) 16%, transparent)',
            border: '1px solid color-mix(in srgb, var(--game-sky) 35%, transparent)',
            color: 'var(--game-sky)',
            flexShrink: 0,
          }}
        >
          <VideoIcon style={{ width: '24px', height: '24px' }} />
        </span>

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
