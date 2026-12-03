import type { SubscriptionSummary } from '@aispeaking/domain/models/userProfile';
import { CrownIcon, GameText, GlassCard, toFaDigits } from '@aispeaking/ui';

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
      tone={isSubscriber ? 'gold' : 'ruby'}
      interactive
      onClick={onUpgradeClick}
      aria-label={isSubscriber ? 'مدیریت اشتراک' : 'خرید اشتراک'}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '42px',
                height: '42px',
                borderRadius: '13px',
                background: isSubscriber
                  ? 'color-mix(in srgb, var(--game-gold) 18%, transparent)'
                  : 'color-mix(in srgb, var(--game-ruby) 14%, transparent)',
                color: isSubscriber ? 'var(--game-gold)' : 'var(--game-text-secondary)',
                flexShrink: 0,
              }}
            >
              <CrownIcon style={{ width: '22px', height: '22px' }} />
            </span>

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
                        background: 'color-mix(in srgb, var(--game-gold) 20%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--game-gold) 35%, transparent)',
                      }}
                    >
                      <GameText size={11} bold color="var(--game-gold)">
                        {`${toFaDigits(subscription.remainingDays)} روز مانده`}
                      </GameText>
                    </span>
                  </div>
                  {expiresAt && expiresAt.trim().length > 0 ? (
                    <GameText size={11} color="var(--game-text-secondary)">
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
                  <GameText size={11} lineHeight={17} color="var(--game-text-secondary)">
                    دسترسی نامحدود به تمامی مراحل، سناریوها و مکالمه هوش مصنوعی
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
              borderRadius: '14px',
              background: 'color-mix(in srgb, var(--game-coral) 15%, transparent)',
              border: '1px solid color-mix(in srgb, var(--game-coral) 30%, transparent)',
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
