import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import type { SubscriptionPlan } from '@aispeaking/domain';
import {
  calculateDiscountedPrice,
  DEFAULT_SUBSCRIPTION_PLANS,
  isPlanCurrentlyActive,
  PLAN_ACCENT_EMERALD,
  PLAN_ACCENT_PEACH,
  PLAN_ACCENT_SKY,
  resolveActivePlanTitle,
  resolvePlanAccentColor,
} from '@aispeaking/domain';
import {
  AppLoadingIndicator,
  AppSnackbar,
  GameButton,
  GameText,
  NoiseBg,
  useIsDesktop,
} from '@aispeaking/ui';
import type { SubscriptionIntent, SubscriptionUiState } from './SubscriptionContract.js';
import { ActiveSubscriberBanner } from './components/ActiveSubscriberBanner.js';
import { ModernPlanCard } from './components/ModernPlanCard.js';
import { ModernPromoRow } from './components/ModernPromoRow.js';
import { ModernSubscriptionHeader } from './components/ModernSubscriptionHeader.js';
import { SubscriptionRegisterSheet } from './SubscriptionRegisterSheet.js';
import './SubscriptionScreen.css';

export interface SubscriptionScreenProps {
  readonly uiState: SubscriptionUiState;
  readonly onIntent: (intent: SubscriptionIntent) => void;
}

const GLOW_ACCENTS = [PLAN_ACCENT_PEACH, PLAN_ACCENT_EMERALD, PLAN_ACCENT_SKY] as const;

/** Dynamic bottom ambient glow rendered as stacked layers that cross-fade on opacity only. */
function AmbientGlow({ activeAccent }: { readonly activeAccent: string }) {
  return (
    <div className="subscription-glow" data-active-accent={activeAccent} aria-hidden="true">
      {GLOW_ACCENTS.map((accent) => (
        <div
          key={accent}
          className="subscription-glow-layer"
          style={{
            '--sub-accent': accent,
            opacity: accent === activeAccent ? 1 : 0,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

/**
 * Subscription pricing screen (`/subscription`): a Compose-parity 3-card showcase rendered
 * with frosted `GlassCard` surfaces over `NoiseBg` and a dynamic bottom ambient glow.
 */
export function SubscriptionScreen({ uiState, onIntent }: SubscriptionScreenProps) {
  const isDesktop = useIsDesktop();
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const suppressScrollUntilRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);

  // Cancel any pending animation frame when the screen unmounts.
  useEffect(
    () => () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    },
    [],
  );

  const selectPlan = useCallback(
    (planId: string) => {
      // Ignore the programmatic scroll that follows a deliberate selection.
      suppressScrollUntilRef.current = Date.now() + 500;
      // Center the selected card in the mobile carousel (no-op on the desktop grid / when
      // `scrollIntoView` is unavailable, e.g. jsdom).
      const target = carouselRef.current?.querySelector<HTMLElement>(
        `[data-testid="plan-card-${planId}"]`,
      );
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
      onIntent({ type: 'SELECT_PLAN', planId });
    },
    [onIntent],
  );

  const effectivePlans: readonly SubscriptionPlan[] =
    uiState.plans.length > 0 ? uiState.plans : DEFAULT_SUBSCRIPTION_PLANS;

  const selectedPlan =
    effectivePlans.find((plan) => plan.id === uiState.selectedPlanId) ?? effectivePlans[1] ?? null;
  const activeAccent = selectedPlan ? resolvePlanAccentColor(selectedPlan) : PLAN_ACCENT_EMERALD;
  const selectedIndex = effectivePlans.findIndex((plan) => plan.id === selectedPlan?.id);

  const isSubscriber = uiState.currentStatus?.isSubscriber === true;

  // RTL-safe coverflow tracking: pick the card whose center is closest to the viewport center.
  // Coalesced into a single `requestAnimationFrame` tick so bursts of scroll events don't
  // trigger repeated layout reads (getBoundingClientRect) on every raw event.
  const handleCarouselScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      if (Date.now() < suppressScrollUntilRef.current) return;
      const el = carouselRef.current;
      if (!el || typeof el.getBoundingClientRect !== 'function') return;
      const containerRect = el.getBoundingClientRect();
      if (containerRect.width <= 0) return;
      const centerX = containerRect.left + containerRect.width / 2;

      let closestId: string | null = null;
      let minDistance = Number.POSITIVE_INFINITY;
      el.querySelectorAll<HTMLElement>('[data-testid^="plan-card-"]').forEach((node) => {
        const rect = node.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - centerX);
        if (distance < minDistance) {
          minDistance = distance;
          closestId = node.getAttribute('data-testid')?.replace('plan-card-', '') ?? null;
        }
      });

      if (closestId && closestId !== uiState.selectedPlanId) {
        onIntent({ type: 'SELECT_PLAN', planId: closestId });
      }
    });
  };

  const renderPlanCard = (plan: SubscriptionPlan) => (
    <ModernPlanCard
      key={plan.id}
      plan={plan}
      finalPriceTomans={calculateDiscountedPrice(plan, uiState.appliedDiscountPercent)}
      isSelected={plan.id === selectedPlan?.id}
      isPurchasing={uiState.isPurchasing}
      purchaseProgressMessage={uiState.purchaseProgressMessage}
      isCurrentActivePlan={isPlanCurrentlyActive(uiState.currentStatus, plan)}
      remainingDays={uiState.currentStatus?.remainingDays ?? 0}
      onCardClick={() => selectPlan(plan.id)}
      onPurchaseClick={() => {
        selectPlan(plan.id);
        onIntent({ type: 'PURCHASE_SELECTED_PLAN' });
      }}
    />
  );

  return (
    <main dir="rtl" className="subscription-root">
      <NoiseBg />
      <AmbientGlow activeAccent={activeAccent} />

      <ModernSubscriptionHeader onNavigateBack={() => onIntent({ type: 'BACK_CLICKED' })} />

      <div className="subscription-body">
        {isSubscriber ? (
          <ActiveSubscriberBanner
            activePlanTitle={resolveActivePlanTitle(effectivePlans, uiState.currentStatus)}
            remainingDays={uiState.currentStatus?.remainingDays ?? 0}
          />
        ) : null}

        <ModernPromoRow
          promoCode={uiState.promoCodeInput}
          appliedDiscountPercent={uiState.appliedDiscountPercent}
          feedbackMessage={uiState.promoFeedbackMessage}
          isError={uiState.isPromoError}
          isLoading={uiState.isPromoLoading}
          onPromoCodeChanged={(code) => onIntent({ type: 'ON_PROMO_CODE_CHANGED', code })}
          onApplyClicked={() => onIntent({ type: 'APPLY_PROMO_CODE' })}
          onClearClicked={() => onIntent({ type: 'CLEAR_PROMO_CODE' })}
        />

        {uiState.isLoading && uiState.plans.length === 0 ? (
          <div className="subscription-center-state" data-testid="subscription-loading">
            <AppLoadingIndicator size={40} color={activeAccent} />
            <GameText size={14} color="var(--game-text-secondary)" align="center">
              در حال آماده‌سازی تعرفه‌های اشتراک…
            </GameText>
          </div>
        ) : (
          <div className="subscription-content">
            {uiState.errorMessage && uiState.plans.length === 0 ? (
              <div className="subscription-inline-error" role="status">
                <GameText size={12} align="center" color="var(--game-coral)">
                  {uiState.errorMessage}
                </GameText>
              </div>
            ) : null}

            {isDesktop ? (
              <div className="subscription-grid">{effectivePlans.map(renderPlanCard)}</div>
            ) : (
              <>
                <div
                  className="subscription-carousel"
                  ref={carouselRef}
                  onScroll={handleCarouselScroll}
                  role="list"
                  aria-label="پلن‌های اشتراک"
                >
                  {effectivePlans.map(renderPlanCard)}
                </div>

                <div className="subscription-dots" role="tablist" aria-label="انتخاب پلن">
                  {effectivePlans.map((plan, index) => (
                    <button
                      key={plan.id}
                      type="button"
                      role="tab"
                      aria-selected={index === selectedIndex}
                      aria-label={plan.titleFa}
                      className={`subscription-dot${
                        index === selectedIndex ? ' subscription-dot--active' : ''
                      }`}
                      style={
                        index === selectedIndex
                          ? ({ '--sub-accent': resolvePlanAccentColor(plan) } as CSSProperties)
                          : undefined
                      }
                      onClick={() => selectPlan(plan.id)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <AppSnackbar message={uiState.snackbarMessage} />

      <SubscriptionRegisterSheet
        visible={uiState.showRegisterSheet}
        step={uiState.registerStep}
        isLoading={uiState.isRegisterLoading}
        errorMessage={uiState.registerError}
        onDismiss={() => onIntent({ type: 'DISMISS_REGISTER_SHEET' })}
        onSendOtp={(phone) => onIntent({ type: 'SEND_REGISTER_OTP', phone })}
        onVerifyOtp={(phone, otp) => onIntent({ type: 'VERIFY_REGISTER_OTP', phone, otp })}
        onEditPhone={() => onIntent({ type: 'RESET_REGISTER_STEP' })}
      />
    </main>
  );
}
