import { GameText, GlassCard, SupportIcon } from '@aispeaking/ui';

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
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
            border: '1px solid color-mix(in srgb, var(--game-blue) 28%, transparent)',
            color: 'var(--game-blue)',
            flexShrink: 0,
          }}
        >
          <SupportIcon style={{ width: '24px', height: '24px' }} />
        </span>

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
