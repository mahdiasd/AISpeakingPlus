import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resolvePaymentResultStatus } from '@aispeaking/domain';
import { PaymentResultScreen } from '@aispeaking/feature-subscription';
import { appQueryClient, invalidateAfterSubscriptionChange } from '../query/queryClient.js';
import { logEvent, recordError } from '../telemetry/telemetry.js';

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

  const loggedRef = useRef(false);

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

  return (
    <PaymentResultScreen
      {...params}
      onNavigateHome={() => navigate('/home')}
      onNavigateProfile={() => navigate('/profile')}
      onRetryPayment={() => navigate('/subscription')}
    />
  );
}

export default PaymentResultRoute;
