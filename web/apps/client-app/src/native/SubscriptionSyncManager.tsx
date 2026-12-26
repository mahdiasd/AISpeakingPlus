import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { appContainer } from '../di/container.js';
import { getDistributionChannel, isCapacitorDistribution } from '../config/distribution.js';
import { appQueryClient, invalidateAfterSubscriptionChange } from '../query/queryClient.js';
import { MarketBilling } from './marketBillingPlugin.js';

const SYNC_COOLDOWN_MS = 30_000;

function mapSkuToPlanId(sku: string): string {
  const normalized = sku.trim().toLowerCase();
  if (normalized === 'sub_1m_v2' || normalized === '30_day' || normalized === 'plan-1m' || normalized === '1_month') {
    return 'plan-1m';
  }
  if (normalized === 'sub_3m_v2' || normalized === '90_day' || normalized === 'plan-3m' || normalized === '3_months') {
    return 'plan-3m';
  }
  if (normalized === 'sub_6m_v2' || normalized === '180_day' || normalized === 'plan-6m' || normalized === '6_months') {
    return 'plan-6m';
  }
  return sku.trim();
}

/**
 * Checks subscription status on app launch and foreground resume, and on CafeBazaar
 * reconciles any active native subscription that has not yet been verified on the server.
 */
export function SubscriptionSyncManager() {
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    let lastSyncAt = 0;
    const attemptedTokens = new Set<string>();

    const syncSubscription = async (force = false) => {
      if (cancelled || inFlight) return;
      const now = Date.now();
      if (!force && lastSyncAt > 0 && now - lastSyncAt < SYNC_COOLDOWN_MS) return;

      const token = await appContainer.authRepository.getToken();
      if (cancelled || !token || token.trim().length === 0) return;

      inFlight = true;
      lastSyncAt = now;

      try {
        const statusRes = await appContainer.checkSubscriptionStatusUseCase.execute();
        if (cancelled) return;

        if (getDistributionChannel() !== 'cafebazaar') return;
        if (statusRes.ok && statusRes.data.isSubscriber) return;

        let activeSubs: readonly {
          readonly purchaseToken: string;
          readonly orderId?: string | null;
          readonly sku: string;
          readonly developerPayload?: string | null;
          readonly market: string;
        }[] = [];

        try {
          const res = await MarketBilling.getActiveSubscriptions?.();
          activeSubs = res?.subscriptions ?? [];
        } catch {
          return;
        }

        if (cancelled || activeSubs.length === 0) return;

        let verifiedAny = false;
        for (const sub of activeSubs) {
          if (cancelled) break;
          if (!sub.purchaseToken || attemptedTokens.has(sub.purchaseToken)) continue;
          attemptedTokens.add(sub.purchaseToken);

          const verifyRes = await appContainer.verifyMarketPurchaseUseCase.execute({
            market: 'CAFE_BAZAAR',
            planId: mapSkuToPlanId(sub.sku),
            sku: sub.sku,
            purchaseToken: sub.purchaseToken,
            orderId: sub.orderId ?? null,
            developerPayload: sub.developerPayload ?? null,
          });

          if (verifyRes.ok) {
            verifiedAny = true;
          }
        }

        if (verifiedAny && !cancelled) {
          await invalidateAfterSubscriptionChange(appQueryClient);
        }
      } catch {
        // Startup subscription sync is best-effort and must never crash the app.
      } finally {
        inFlight = false;
      }
    };

    void syncSubscription(true);

    let removeListener: (() => Promise<void>) | undefined;
    if (isCapacitorDistribution()) {
      void App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void syncSubscription(false);
        }
      }).then((handle) => {
        if (cancelled) {
          void handle.remove();
        } else {
          removeListener = () => handle.remove();
        }
      });
    }

    return () => {
      cancelled = true;
      if (removeListener) {
        void removeListener();
      }
    };
  }, []);

  return null;
}
