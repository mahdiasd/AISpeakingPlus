import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resolvePaymentResultStatus } from '@aispeaking/domain';
import { PaymentResultScreen } from '@aispeaking/feature-subscription';
import { getDistributionChannel } from '../config/distribution.js';
import { appContainer } from '../di/container.js';
import { MarketBilling } from '../native/marketBillingPlugin.js';
import { triggerSubscriptionForceSync } from '../native/SubscriptionSyncManager.js';
import { appQueryClient, invalidateAfterSubscriptionChange } from '../query/queryClient.js';
import { logEvent, recordError } from '../telemetry/telemetry.js';

interface RecoveredPaymentResult {
  readonly refId: string | null;
  readonly orderId: string | null;
  readonly plan: string | null;
  readonly planTitle: string | null;
}

function mapSkuToPlanInfo(sku: string): { readonly planId: string; readonly planTitle: string } {
  const normalized = sku.trim().toLowerCase();
  if (
    normalized === 'sub_1m_v2' ||
    normalized === '30_day' ||
    normalized === 'plan-1m' ||
    normalized === '1_month'
  ) {
    return { planId: 'plan-1m', planTitle: 'اشتراک ۱ ماهه' };
  }
  if (
    normalized === 'sub_3m_v2' ||
    normalized === '90_day' ||
    normalized === 'plan-3m' ||
    normalized === '3_months'
  ) {
    return { planId: 'plan-3m', planTitle: 'اشتراک ۳ ماهه ویژه' };
  }
  if (
    normalized === 'sub_6m_v2' ||
    normalized === '180_day' ||
    normalized === 'plan-6m' ||
    normalized === '6_months'
  ) {
    return { planId: 'plan-6m', planTitle: 'اشتراک ۶ ماهه طلایی' };
  }
  return { planId: sku.trim(), planTitle: 'اشتراک ویژه' };
}

export function PaymentResultRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const params = useMemo(
    () => ({
      status: resolvePaymentResultStatus(
        searchParams.get('status') ?? searchParams.get('payment_status'),
      ),
      refId: searchParams.get('ref_id'),
      orderId: searchParams.get('order_id'),
      planTitle: searchParams.get('plan_title'),
      plan: searchParams.get('plan'),
      error: searchParams.get('error'),
      market: searchParams.get('market'),
    }),
    [searchParams],
  );

  const [recoveredResult, setRecoveredResult] = useState<RecoveredPaymentResult | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);

  const loggedRef = useRef(false);
  const autoRecoveryRanRef = useRef(false);
  const inFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const checkAndRecoverBazaarPayment = useCallback(async (isAuto: boolean) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    try {
      const token = await appContainer.authRepository.getToken();
      if (!token || token.trim().length === 0) {
        if (!isAuto && isMountedRef.current) {
          setRecoveryMessage('برای بررسی وضعیت پرداخت، ابتدا وارد حساب کاربری خود شوید.');
        }
        return;
      }

      if (isMountedRef.current) {
        setIsCheckingPayment(true);
        setRecoveryMessage('در حال بررسی وضعیت پرداخت در کافه‌بازار...');
      }

      const res = await MarketBilling.getActiveSubscriptions?.();
      const activeSubs = res?.subscriptions ?? [];
      for (const sub of activeSubs) {
        if (!sub.purchaseToken) continue;
        const { planId, planTitle } = mapSkuToPlanInfo(sub.sku);
        const verifyRes = await appContainer.verifyMarketPurchaseUseCase.execute({
          market: 'CAFE_BAZAAR',
          planId,
          sku: sub.sku,
          purchaseToken: sub.purchaseToken,
          orderId: sub.orderId ?? null,
          developerPayload: sub.developerPayload ?? null,
          promoCode: sub.developerPayload?.trim() || null,
        });
        if (verifyRes.ok) {
          await invalidateAfterSubscriptionChange(appQueryClient);
          if (isMountedRef.current) {
            setRecoveredResult({
              refId: verifyRes.data.transactionId || sub.orderId || null,
              orderId: sub.orderId ?? null,
              plan: planId,
              planTitle,
            });
            setRecoveryMessage(null);
          }
          return;
        }
        if (
          verifyRes.error.httpStatus === 409 ||
          verifyRes.error.kind === 'CONFLICT'
        ) {
          if (isMountedRef.current) {
            setRecoveryMessage(
              verifyRes.error.message ||
                'این اشتراک کافه‌بازار قبلاً روی حساب کاربری دیگری در اپلیکیشن فعال شده است.',
            );
          }
          return;
        }
      }

      if (isMountedRef.current) {
        if (!isAuto) {
          setRecoveryMessage(
            'خرید تاییدنشده‌ای در کافه‌بازار یافت نشد. در صورت کسر وجه، تا دقایقی دیگر دوباره بررسی کنید یا با پشتیبانی تماس بگیرید.',
          );
        } else {
          setRecoveryMessage(null);
        }
      }
    } catch {
      if (isMountedRef.current) {
        if (!isAuto) {
          setRecoveryMessage('خطا در ارتباط با سرور برای بررسی وضعیت پرداخت. لطفاً دوباره تلاش کنید.');
        } else {
          setRecoveryMessage(null);
        }
      }
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsCheckingPayment(false);
      }
    }
  }, []);

  const isBazaarFailed = getDistributionChannel() === 'cafebazaar' && params.status === 'failed';

  useEffect(() => {
    if (loggedRef.current) return;
    loggedRef.current = true;
    if (params.status === 'success') {
      void invalidateAfterSubscriptionChange(appQueryClient);
      logEvent('subscription_purchase_success', {
        plan_id: params.plan ?? 'unknown',
        market: (params.market ?? 'direct_web').toLowerCase(),
        currency: 'IRR',
      });
      logEvent('purchase', {
        transaction_id: params.refId ?? params.orderId ?? 'unknown',
        item_id: params.plan ?? 'unknown',
        currency: 'IRR',
      });
    } else {
      logEvent('subscription_purchase_failed', {
        plan_id: params.plan ?? 'unknown',
        market: (params.market ?? 'direct_web').toLowerCase(),
        error: params.status === 'cancelled' ? 'cancelled' : 'verify_failed',
      });
      if (params.status !== 'cancelled' && params.error) {
        recordError(new Error(params.error), {
          source: 'payment_verify_error',
          fatal: false,
        });
      }
    }
  }, [params]);

  useEffect(() => {
    if (!isBazaarFailed || autoRecoveryRanRef.current) return;
    autoRecoveryRanRef.current = true;
    void checkAndRecoverBazaarPayment(true);
  }, [isBazaarFailed, checkAndRecoverBazaarPayment]);

  const handleNavigateHome = () => {
    if (!recoveredResult && params.status === 'failed') {
      triggerSubscriptionForceSync();
    }
    navigate('/home');
  };

  if (recoveredResult) {
    return (
      <PaymentResultScreen
        status="success"
        refId={recoveredResult.refId}
        orderId={recoveredResult.orderId}
        plan={recoveredResult.plan}
        planTitle={recoveredResult.planTitle}
        error={null}
        market="CAFE_BAZAAR"
        onNavigateHome={handleNavigateHome}
        onNavigateProfile={() => navigate('/profile')}
        onRetryPayment={() => navigate('/subscription')}
      />
    );
  }

  return (
    <PaymentResultScreen
      {...params}
      isRecovering={isBazaarFailed ? isCheckingPayment : undefined}
      recoveryFeedback={isBazaarFailed ? recoveryMessage : undefined}
      onCheckPaymentStatus={
        isBazaarFailed ? () => void checkAndRecoverBazaarPayment(false) : undefined
      }
      onNavigateHome={handleNavigateHome}
      onNavigateProfile={() => navigate('/profile')}
      onRetryPayment={() => navigate('/subscription')}
    />
  );
}

export default PaymentResultRoute;
