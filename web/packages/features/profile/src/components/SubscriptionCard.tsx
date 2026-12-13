import type { CSSProperties } from 'react';
import type { SubscriptionSummary } from '@aispeaking/domain/models/userProfile';
import { CrownIcon, GameText, toFaDigits } from '@aispeaking/ui';
import { remainingSubscriptionFraction } from '../subscriptionProgress.js';
import { ProfileCard } from './ProfileCard.js';
import { ProfileIconBadge } from './ProfileIconBadge.js';

export interface SubscriptionCardProps {
  readonly subscription: SubscriptionSummary;
  readonly onUpgradeClick: () => void;
}

export function SubscriptionCard({ subscription, onUpgradeClick }: SubscriptionCardProps) {
  const { isSubscriber, remainingDays, expiresAt } = subscription;
  const planTitle = subscription.planTitleFa?.trim() || 'TRIAL';
  const fraction = isSubscriber ? remainingSubscriptionFraction(subscription) : null;
  const accent = isSubscriber ? 'var(--pf-amber-text)' : 'var(--pf-azure-text)';
  const remainingLabel = `${toFaDigits(remainingDays)} روز مانده`;

  return (
    <ProfileCard tone={isSubscriber ? 'amber' : 'azure'}>
      <div className="pf-row-between" style={{ gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
          <ProfileIconBadge accent={accent} size={44} radius={16} backgroundMix={20} borderMix={35}>
            <CrownIcon style={{ width: '22px', height: '22px' }} />
          </ProfileIconBadge>
          <div className="pf-stack" style={{ gap: '4px' }}>
            {isSubscriber ? (
              <>
                <GameText size={16} bold>
                  {planTitle}
                </GameText>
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
                <GameText size={16} bold>
                  طرح رایگان
                </GameText>
                <GameText size={12} lineHeight={18} color="var(--profile-text-secondary)">
                  دسترسی نامحدود به تمامی مراحل و مکالمه‌ها
                </GameText>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="pf-pill-btn pf-pressable"
          onClick={onUpgradeClick}
          aria-label={isSubscriber ? 'مدیریت اشتراک' : 'خرید اشتراک'}
        >
          {isSubscriber ? 'تمدید' : 'خرید اشتراک'}
        </button>
      </div>

      {isSubscriber ? (
        <div className="pf-tile" style={{ gap: '8px', padding: '8px 16px', borderRadius: '20px' }}>
          <div className="pf-row-between">
            <GameText size={12} color="var(--profile-text-secondary)">
              زمان باقی‌مانده از اشتراک
            </GameText>
            <GameText size={14} bold color="var(--pf-amber-text)">
              {remainingLabel}
            </GameText>
          </div>
          {fraction !== null ? (
            <div
              role="progressbar"
              aria-valuenow={Math.round(fraction * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${remainingLabel} از اشتراک`}
              className="pf-progress"
            >
              <span style={{ '--pf-progress': fraction } as CSSProperties} />
            </div>
          ) : null}
        </div>
      ) : null}

      {isSubscriber && remainingDays > 0 && remainingDays <= 7 ? (
        <GameText size={12} bold color="var(--game-coral)">
          اشتراک شما رو به پایان است!
        </GameText>
      ) : null}
    </ProfileCard>
  );
}
