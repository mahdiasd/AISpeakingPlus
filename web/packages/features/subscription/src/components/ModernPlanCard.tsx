import type { CSSProperties } from 'react';
import type { SubscriptionPlan } from '@aispeaking/domain';
import {
  calculateMonthlyEquivalent,
  formatTomansFa,
  resolveDiscountPercent,
  resolvePlanAccentColor,
  resolvePlanSubtitle,
  SUBSCRIPTION_PLAN_FEATURES,
} from '@aispeaking/domain';
import {
  AppLoadingIndicator,
  CrownIcon,
  DoneIcon,
  GameText,
  GlassCard,
  toFaDigits,
  type GlassCardTone,
} from '@aispeaking/ui';
import { PlanHeroIcon } from './PlanHeroIcon.js';

export interface ModernPlanCardProps {
  readonly plan: SubscriptionPlan;
  readonly finalPriceTomans: number;
  readonly isSelected: boolean;
  readonly isPurchasing: boolean;
  readonly purchaseProgressMessage: string | null;
  readonly isSubscriber: boolean;
  readonly isCurrentActivePlan: boolean;
  readonly isLockedByActiveSubscription?: boolean;
  readonly remainingDays: number;
  readonly onPurchaseClick: () => void;
  readonly onCardClick: () => void;
  readonly onCardHover?: () => void;
}

function resolveCardTone(accentColor: string): GlassCardTone {
  if (accentColor === '#FF7A45') return 'peach';
  if (accentColor === '#22C55E') return 'emerald';
  return 'sky';
}

function resolvePurchaseCtaLabel(plan: SubscriptionPlan, isSubscriber: boolean): string {
  if (!isSubscriber) {
    return `خرید ${plan.titleFa}`;
  }
  const months = Math.round(plan.durationDays / 30);
  if (months > 0) {
    return `افزودن ${toFaDigits(months)} ماه به اشتراک`;
  }
  return 'افزودن به اشتراک';
}

/**
 * Frosted `GlassCard` pricing tier matching the Compose `ModernPlanCard`: hero emblem,
 * badge, title, subtitle, ornamental divider, discount + monthly pricing, shared feature
 * checklist, and an active-plan badge or stage-list-style glass CTA.
 */
export function ModernPlanCard({
  plan,
  finalPriceTomans,
  isSelected,
  isPurchasing,
  purchaseProgressMessage,
  isSubscriber,
  isCurrentActivePlan,
  isLockedByActiveSubscription = false,
  remainingDays,
  onPurchaseClick,
  onCardClick,
  onCardHover,
}: ModernPlanCardProps) {
  const accentColor = resolvePlanAccentColor(plan);
  const tone = resolveCardTone(accentColor);
  const subtitle = resolvePlanSubtitle(plan);
  const discountPercent = resolveDiscountPercent(plan, finalPriceTomans);
  const monthlyPrice = calculateMonthlyEquivalent(plan, finalPriceTomans);
  const originalPrice = plan.originalPriceTomans;
  const hasDiscount = originalPrice !== null && originalPrice > finalPriceTomans;
  const ctaLabel = resolvePurchaseCtaLabel(plan, isSubscriber);
  const isButtonLoading = isPurchasing && isSelected;
  const isButtonDisabled = isPurchasing && !isSelected;

  return (
    <div
      className="plan-card-cell"
      data-testid={`plan-card-${plan.id}`}
      data-plan-selected={isSelected ? 'true' : 'false'}
      onClick={onCardClick}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') {
          onCardHover?.();
        }
      }}
    >
      <GlassCard
        tone={tone}
        borderRadius={28}
        interactive={false}
        className={`plan-card${isSelected ? ' plan-card--selected' : ''}`}
        contentClassName="plan-card-inner"
        style={{ '--plan-accent': accentColor } as CSSProperties}
      >
        <div className="plan-card-hero">
          <PlanHeroIcon accentColor={accentColor} size={44} />
        </div>

        {plan.badge ? (
          <span className="plan-card-badge" style={{ color: accentColor }}>
            {plan.badge}
          </span>
        ) : null}

        <GameText size={19} lineHeight={26} bold align="center" className="plan-card-title">
          {plan.titleFa}
        </GameText>

        <GameText
          size={11}
          lineHeight={16}
          align="center"
          color="var(--game-text-secondary)"
          className="plan-card-subtitle"
        >
          {subtitle}
        </GameText>

        <div className="plan-card-divider" aria-hidden="true">
          <span className="plan-card-divider-line plan-card-divider-line--start" />
          <span className="plan-card-divider-dot" />
          <span className="plan-card-divider-line plan-card-divider-line--end" />
        </div>

        <div className="plan-card-pricing">
          {hasDiscount && originalPrice !== null ? (
            <div className="plan-card-original">
              <GameText size={12} color="var(--game-text-muted)" style={{ textDecoration: 'line-through' }}>
                {`${formatTomansFa(originalPrice)} تومان`}
              </GameText>
              {discountPercent > 0 ? (
                <span className="plan-card-discount-pill" style={{ color: accentColor }}>
                  {`${toFaDigits(discountPercent)}٪ تخفیف`}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="plan-card-final">
            <GameText size={23} bold style={{ letterSpacing: 0 }}>
              {formatTomansFa(finalPriceTomans)}
            </GameText>
            <GameText size={12} color="var(--game-text-secondary)">
              تومان
            </GameText>
          </div>

          {monthlyPrice !== null ? (
            <GameText size={11} bold style={{ color: accentColor }}>
              {`معادل ماهانه ${formatTomansFa(monthlyPrice)} تومان`}
            </GameText>
          ) : null}
        </div>

        <ul className="plan-card-features">
          {SUBSCRIPTION_PLAN_FEATURES.map((feature) => (
            <li key={feature} className="plan-card-feature">
              <span className="plan-card-feature-badge" style={{ background: accentColor }}>
                <DoneIcon style={{ width: '11px', height: '11px', color: '#FFFFFF' }} />
              </span>
              <GameText size={11.5} lineHeight={17} bold>
                {feature}
              </GameText>
            </li>
          ))}
        </ul>

        <div className="plan-card-footer">
          {isCurrentActivePlan ? (
            <div className="plan-card-active-badge" style={{ borderColor: accentColor }}>
              <CrownIcon style={{ width: '18px', height: '18px', color: '#FFC83D' }} />
              <GameText size={13} bold color="var(--sub-emerald-strong)" maxLines={1}>
                {remainingDays > 0
                  ? `اشتراک فعال (${toFaDigits(remainingDays)} روز باقی‌مانده)`
                  : 'اشتراک فعال'}
              </GameText>
            </div>
          ) : isLockedByActiveSubscription ? (
            <div className="plan-card-locked-badge" role="status">
              <GameText size={12} bold color="var(--game-text-secondary)" align="center" maxLines={1}>
                پس از پایان اشتراک فعلی قابل خرید است
              </GameText>
            </div>
          ) : (
            <button
              type="button"
              className={`ai-glass-cta ai-glass-cta--${tone} ai-pressable ai-pressable-hover plan-card-cta-btn`}
              onClick={(event) => {
                event.stopPropagation();
                onPurchaseClick();
              }}
              disabled={isButtonDisabled || isButtonLoading}
            >
              {isButtonLoading ? (
                <AppLoadingIndicator
                  size={17}
                  strokeWidth={2}
                  color={accentColor}
                  trackColor="rgba(255, 255, 255, 0.24)"
                />
              ) : (
                <CrownIcon style={{ width: '16px', height: '16px', color: accentColor }} />
              )}
              <span>{ctaLabel}</span>
            </button>
          )}
        </div>

        {isPurchasing && isSelected && purchaseProgressMessage ? (
          <GameText size={11} align="center" color="var(--game-text-secondary)" maxLines={1}>
            {purchaseProgressMessage}
          </GameText>
        ) : null}
      </GlassCard>
    </div>
  );
}
