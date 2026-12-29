// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppError, errResult, okResult } from '@aispeaking/domain';

const mocks = vi.hoisted(() => ({
  getDistributionChannel: vi.fn(() => 'cafebazaar'),
  getToken: vi.fn(async () => 'jwt-token-123'),
  verifyExecute: vi.fn(),
  getActiveSubscriptions: vi.fn(),
  invalidateAfterSubscriptionChange: vi.fn(async () => undefined),
  triggerSubscriptionForceSync: vi.fn(),
  logEvent: vi.fn(),
  recordError: vi.fn(),
}));

vi.mock('../../config/distribution.js', () => ({
  getDistributionChannel: mocks.getDistributionChannel,
  isCapacitorDistribution: () => true,
}));

vi.mock('../../di/container.js', () => ({
  appContainer: {
    authRepository: {
      getToken: mocks.getToken,
    },
    verifyMarketPurchaseUseCase: {
      execute: mocks.verifyExecute,
    },
  },
}));

vi.mock('../../native/marketBillingPlugin.js', () => ({
  MarketBilling: {
    getActiveSubscriptions: mocks.getActiveSubscriptions,
  },
}));

vi.mock('../../native/SubscriptionSyncManager.js', () => ({
  triggerSubscriptionForceSync: mocks.triggerSubscriptionForceSync,
  SUBSCRIPTION_FORCE_SYNC_EVENT: 'aispeaking:force-subscription-sync',
}));

vi.mock('../../query/queryClient.js', () => ({
  appQueryClient: {},
  invalidateAfterSubscriptionChange: mocks.invalidateAfterSubscriptionChange,
}));

vi.mock('../../telemetry/telemetry.js', () => ({
  logEvent: mocks.logEvent,
  recordError: mocks.recordError,
}));

import { PaymentResultRoute } from '../PaymentResultRoute.js';

async function flushAsync() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function findButtonByText(container: HTMLElement, text: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll('button')).find((btn) =>
    btn.textContent?.includes(text),
  );
}

describe('PaymentResultRoute', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    vi.clearAllMocks();
    mocks.getDistributionChannel.mockReturnValue('cafebazaar');
    mocks.getToken.mockResolvedValue('jwt-token-123');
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

  async function renderRoute(initialEntry = '/payment-result?status=failed&market=CAFE_BAZAAR') {
    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/payment-result" element={<PaymentResultRoute />} />
            <Route path="/home" element={<div data-testid="home-page">HOME</div>} />
          </Routes>
        </MemoryRouter>,
      );
    });
    await flushAsync();
  }

  it('auto-recovers active CafeBazaar subscription on mount, passes promoCode from developerPayload, invalidates cache, and transitions to success', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({
      subscriptions: [
        {
          purchaseToken: 'tok-auto-recover',
          orderId: 'ord-auto-1',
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
        transactionId: 'tx-recovered-1',
      }),
    );

    await renderRoute();

    expect(mocks.getActiveSubscriptions).toHaveBeenCalledTimes(1);
    expect(mocks.verifyExecute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-1m',
      sku: 'sub_1m_v2',
      purchaseToken: 'tok-auto-recover',
      orderId: 'ord-auto-1',
      developerPayload: 'DEY_98',
      promoCode: 'DEY_98',
    });
    expect(mocks.invalidateAfterSubscriptionChange).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('پرداخت با موفقیت انجام شد!');
    expect(container.textContent).toContain('tx-recovered-1');
  });

  it('recovers when user clicks the manual recovery button after initial auto check misses', async () => {
    mocks.getActiveSubscriptions
      .mockRejectedValueOnce(new Error('network offline'))
      .mockResolvedValueOnce({
        subscriptions: [
          {
            purchaseToken: 'tok-manual-recover',
            orderId: 'ord-manual-1',
            sku: 'sub_3m_v2',
            developerPayload: 'GOLD20',
            market: 'CAFE_BAZAAR',
          },
        ],
      });
    mocks.verifyExecute.mockResolvedValue(
      okResult({
        isSubscriber: true,
        planType: '3_MONTHS',
        expiresAt: '2027-04-01T00:00:00Z',
        remainingDays: 90,
        transactionId: 'tx-manual-99',
      }),
    );

    await renderRoute();
    expect(container.textContent).toContain('پرداخت انجام نشد');

    const retryButton = findButtonByText(container, 'بررسی مجدد وضعیت پرداخت');
    expect(retryButton).toBeDefined();

    await act(async () => {
      retryButton?.click();
    });
    await flushAsync();

    expect(mocks.getActiveSubscriptions).toHaveBeenCalledTimes(2);
    expect(mocks.verifyExecute).toHaveBeenCalledWith({
      market: 'CAFE_BAZAAR',
      planId: 'plan-3m',
      sku: 'sub_3m_v2',
      purchaseToken: 'tok-manual-recover',
      orderId: 'ord-manual-1',
      developerPayload: 'GOLD20',
      promoCode: 'GOLD20',
    });
    expect(mocks.invalidateAfterSubscriptionChange).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('پرداخت با موفقیت انجام شد!');
  });

  it('dispatches triggerSubscriptionForceSync when navigating home from failed state', async () => {
    mocks.getActiveSubscriptions.mockResolvedValue({ subscriptions: [] });
    mocks.verifyExecute.mockResolvedValue(errResult(createAppError('INTERNAL_SERVER', 'down', 500)));

    await renderRoute();

    const homeButton = findButtonByText(container, 'بازگشت به صفحه اصلی');
    expect(homeButton).toBeDefined();

    await act(async () => {
      homeButton?.click();
    });
    await flushAsync();

    expect(mocks.triggerSubscriptionForceSync).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('HOME');
  });
});
