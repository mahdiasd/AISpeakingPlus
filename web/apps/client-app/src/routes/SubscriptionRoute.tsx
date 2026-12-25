import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SubscriptionScreen,
  useSubscriptionController,
  type SubscriptionEffect,
} from '@aispeaking/feature-subscription';
import { appContainer } from '../di/container.js';
import { logEvent } from '../telemetry/telemetry.js';

export function SubscriptionRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: SubscriptionEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/home');
          break;
        case 'OPEN_PAYMENT_URL':
          window.location.assign(effect.url);
          break;
        case 'NAVIGATE_TO_PAYMENT_RESULT': {
          const query = new URLSearchParams();
          query.set('status', effect.params.status);
          if (effect.params.refId) query.set('ref_id', effect.params.refId);
          if (effect.params.orderId) query.set('order_id', effect.params.orderId);
          if (effect.params.plan) query.set('plan', effect.params.plan);
          if (effect.params.planTitle) query.set('plan_title', effect.params.planTitle);
          if (effect.params.market) query.set('market', effect.params.market);
          if (effect.params.error) query.set('error', effect.params.error);
          navigate(`/payment-result?${query.toString()}`, { replace: true });
          break;
        }
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useSubscriptionController({
    getSubscriptionPlansUseCase: appContainer.getSubscriptionPlansUseCase,
    checkSubscriptionStatusUseCase: appContainer.checkSubscriptionStatusUseCase,
    validatePromoCodeUseCase: appContainer.validatePromoCodeUseCase,
    createDirectCheckoutUseCase: appContainer.createDirectCheckoutUseCase,
    billingGateway: appContainer.billingGateway,
    sendOtpUseCase: appContainer.sendOtpUseCase,
    verifyOtpUseCase: appContainer.verifyOtpUseCase,
    syncGuestProgressUseCase: appContainer.syncGuestProgressUseCase,
    authRepository: appContainer.authRepository,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return <SubscriptionScreen uiState={uiState} onIntent={processIntent} />;
}

export default SubscriptionRoute;
