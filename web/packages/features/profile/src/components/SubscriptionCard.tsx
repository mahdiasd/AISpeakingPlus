import type { SubscriptionSummary } from '@aispeaking/domain/models/userProfile';
import { CrownIcon, GameText, GlassCard, toFaDigits } from '@aispeaking/ui';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SubscriptionCardProps {
  readonly subscription: SubscriptionSummary;
  readonly onUpgradeClick: () => void;
}

function ctaLabel(isSubscriber: boolean): string {
  return isSubscriber ? 'تمدید' : 'خرید اشتراک';
}

export function SubscriptionCard({ subscription, onUpgradeClick }: SubscriptionCardProps) {
  const { isSubscriber } = subscription;
  const planTitle = subscription.planTitleFa?.trim() || 'TRIAL';
  const expiresAt = subscription.expiresAt;

  return (
    <GlassCard
      tone={isSubscriber ? 'gold' : 'slate'}
      borderRadius={24}
      interactive
      onClick={onUpgradeClick}
      aria-label={isSubscriber ? 'مدیریت اشتراک' : 'خرید اشتراک'}
      style={{ height: '100%' }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '14px',
          padding: '18px',
          height: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <ProfileIconBadge
              accent={isSubscriber ? 'var(--game-gold)' : 'var(--game-blue)'}
              size={42}
              radius={13}
              backgroundMix={15}
              borderMix={30}
            >
              <CrownIcon style={{ width: '21px', height: '21px' }} />
            </ProfileIconBadge>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
              {isSubscriber ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <GameText size={17} bold color="var(--game-gold)">
                      {planTitle}
                    </GameText>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '10px',
                        background: 'color-mix(in srgb, var(--game-gold) 18%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--game-gold) 35%, transparent)',
                      }}
                    >
                      <GameText size={11} bold color="var(--game-gold)">
                        {`${toFaDigits(subscription.remainingDays)} روز مانده`}
                      </GameText>
                    </span>
                  </div>
                  {expiresAt && expiresAt.trim().length > 0 ? (
                    <GameText size={12} color="var(--profile-text-secondary)">
                      {'اعتبار تا '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        {toFaDigits(expiresAt.slice(0, 10))}
                      </span>
                    </GameText>
                  ) : null}
                </>
              ) : (
                <>
                  <GameText size={15} bold>
                    طرح رایگان
                  </GameText>
                  <GameText size={12} lineHeight={18} color="var(--profile-text-secondary)">
                    دسترسی نامحدود به تمامی مراحل و مکالمه‌ها
                  </GameText>
                </>
              )}
            </div>
          </div>

          <span className={`ai-glass-cta ai-glass-cta--${isSubscriber ? 'slate' : 'gold'}`}>
            {ctaLabel(isSubscriber)}
          </span>
        </div>

        {isSubscriber && subscription.remainingDays > 0 && subscription.remainingDays <= 7 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 12px',
              borderRadius: '12px',
              background: 'color-mix(in srgb, var(--game-coral) 14%, transparent)',
              border: '1px solid color-mix(in srgb, var(--game-coral) 32%, transparent)',
            }}
          >
            <GameText size={12} bold color="var(--game-coral)">
              اشتراک شما رو به پایان است!
            </GameText>
          </div>
        ) : null}
      </div>
    </GlassCard>
  );
}
