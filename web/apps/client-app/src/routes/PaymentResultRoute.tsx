import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resolvePaymentResultStatus } from '@aispeaking/domain';
import { PaymentResultScreen } from '@aispeaking/feature-subscription';
import { appQueryClient, invalidateAfterSubscriptionChange } from '../query/queryClient.js';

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

  useEffect(() => {
    if (params.status === 'success') {
      void invalidateAfterSubscriptionChange(appQueryClient);
    }
  }, [params.status]);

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
