// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppError, errResult, okResult } from '@aispeaking/domain';

const mocks = vi.hoisted(() => ({
  getDistributionChannel: vi.fn(() => 'cafebazaar'),
  isCapacitorDistribution: vi.fn(() => true),
  getToken: vi.fn(async () => 'jwt-token-123'),
  checkStatusExecute: vi.fn(),
  verifyExecute: vi.fn(),
  getActiveSubscriptions: vi.fn(),
  invalidateAfterSubscriptionChange: vi.fn(async () => undefined),
  addListener: vi.fn(async () => ({ remove: vi.fn(async () => undefined) })),
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: mocks.addListener,
  },
}));

vi.mock('../../config/distribution.js', () => ({
  getDistributionChannel: mocks.getDistributionChannel,
  isCapacitorDistribution: mocks.isCapacitorDistribution,
}));

vi.mock('../../di/container.js', () => ({
  appContainer: {
    authRepository: {
      getToken: mocks.getToken,
    },
    checkSubscriptionStatusUseCase: {
      execute: mocks.checkStatusExecute,
    },
    verifyMarketPurchaseUseCase: {
      execute: mocks.verifyExecute,
    },
  },
}));

vi.mock('../marketBillingPlugin.js', () => ({
  MarketBilling: {
    getActiveSubscriptions: mocks.getActiveSubscriptions,
  },
}));

vi.mock('../../query/queryClient.js', () => ({
  appQueryClient: {},
  invalidateAfterSubscriptionChange: mocks.invalidateAfterSubscriptionChange,
}));

import {
  SUBSCRIPTION_FORCE_SYNC_EVENT,
  SubscriptionSyncManager,
  triggerSubscriptionForceSync,
} from '../SubscriptionSyncManager.js';

async function flushAsync() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('SubscriptionSyncManager', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    vi.clearAllMocks();
    mocks.getDistributionChannel.mockReturnValue('cafebazaar');
    mocks.isCapacitorDistribution.mockReturnValue(true);
    mocks.getToken.mockResolvedValue('jwt-token-123');
    mocks.checkStatusExecute.mockResolvedValue(
      okResult({ isSubscriber: false, planType: null, expiresAt: null, remainingDays: 0 }),
    );
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  async function mountManager() {
    await act(async () => {
      root.render(<SubscriptionSyncManager />);
    });
    await flushAsync();
  }

  it('passes promoCode from sub.developerPayload when verifying active CafeBazaar subscription', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({
      subscriptions: [
        {
          purchaseToken: 'tok-sync-promo',
          orderId: 'ord-sync-1',
          sku: 'sub_1m_v2',
          developerPayload: 'DEY_98',
          market: 'CAFE_BAZAAR',
        },
      ],
    });
    mocks.verifyExecute.mockResolvedValue(
      okResult({
        isSubscriber: true,
        planType: '1_MONTH',
        expiresAt: '2027-02-01T00:00:00Z',
        remainingDays: 30,
        transactionId: 'tx-sync-1',
      }),
    );

    await mountManager();

    expect(mocks.verifyExecute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-1m',
      sku: 'sub_1m_v2',
      purchaseToken: 'tok-sync-promo',
      orderId: 'ord-sync-1',
      developerPayload: 'DEY_98',
      promoCode: 'DEY_98',
    });
    expect(mocks.invalidateAfterSubscriptionChange).toHaveBeenCalledTimes(1);
  });

  it('does not block a token on transient 500 error and retries it on triggerSubscriptionForceSync', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({
      subscriptions: [
        {
          purchaseToken: 'tok-transient-err',
          orderId: 'ord-t1',
          sku: 'sub_1m_v2',
          developerPayload: 'DEY_98',
          market: 'CAFE_BAZAAR',
        },
      ],
    });
    mocks.verifyExecute
      .mockResolvedValueOnce(errResult(createAppError('INTERNAL_SERVER', 'temporary error', 500)))
      .mockResolvedValueOnce(
        okResult({
          isSubscriber: true,
          planType: '1_MONTH',
          expiresAt: '2027-02-01T00:00:00Z',
          remainingDays: 30,
          transactionId: 'tx-retried',
        }),
      );

    await mountManager();
    expect(mocks.verifyExecute).toHaveBeenCalledTimes(1);

    await act(async () => {
      triggerSubscriptionForceSync();
    });
    await flushAsync();

    expect(mocks.verifyExecute).toHaveBeenCalledTimes(2);
    expect(mocks.invalidateAfterSubscriptionChange).toHaveBeenCalledTimes(1);
  });

  it('blocks a token after 409 CONFLICT and does not re-verify it on forceSync', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({
      subscriptions: [
        {
          purchaseToken: 'tok-conflict-409',
          orderId: 'ord-c1',
          sku: 'sub_1m_v2',
          market: 'CAFE_BAZAAR',
        },
      ],
    });
    mocks.verifyExecute.mockResolvedValue(
      errResult(createAppError('CONFLICT', 'owned by another user', 409)),
    );

    await mountManager();
    expect(mocks.verifyExecute).toHaveBeenCalledTimes(1);

    await act(async () => {
      triggerSubscriptionForceSync();
    });
    await flushAsync();

    expect(mocks.verifyExecute).toHaveBeenCalledTimes(1);
  });

  it('blocks a token after successful verification (ok: true)', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({
      subscriptions: [
        {
          purchaseToken: 'tok-success-block',
          orderId: 'ord-s1',
          sku: 'sub_1m_v2',
          market: 'CAFE_BAZAAR',
        },
      ],
    });
    mocks.verifyExecute.mockResolvedValue(
      okResult({
        isSubscriber: true,
        planType: '1_MONTH',
        expiresAt: '2027-02-01T00:00:00Z',
        remainingDays: 30,
        transactionId: 'tx-s1',
      }),
    );

    await mountManager();
    expect(mocks.verifyExecute).toHaveBeenCalledTimes(1);

    await act(async () => {
      triggerSubscriptionForceSync();
    });
    await flushAsync();

    expect(mocks.verifyExecute).toHaveBeenCalledTimes(1);
  });

  it('triggerSubscriptionForceSync dispatches SUBSCRIPTION_FORCE_SYNC_EVENT and bypasses the 30s cooldown', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({ subscriptions: [] });
    const listener = vi.fn();
    window.addEventListener(SUBSCRIPTION_FORCE_SYNC_EVENT, listener);

    await mountManager();
    expect(mocks.checkStatusExecute).toHaveBeenCalledTimes(1);

    await act(async () => {
      triggerSubscriptionForceSync();
    });
    await flushAsync();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(mocks.checkStatusExecute).toHaveBeenCalledTimes(2);

    window.removeEventListener(SUBSCRIPTION_FORCE_SYNC_EVENT, listener);
  });
});
