import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SubscriptionScreen,
  useSubscriptionController,
  type SubscriptionEffect,
} from '@aispeaking/feature-subscription';
import { appContainer } from '../di/container.js';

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
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useSubscriptionController({
    getSubscriptionPlansUseCase: appContainer.getSubscriptionPlansUseCase,
    checkSubscriptionStatusUseCase: appContainer.checkSubscriptionStatusUseCase,
    validatePromoCodeUseCase: appContainer.validatePromoCodeUseCase,
    createDirectCheckoutUseCase: appContainer.createDirectCheckoutUseCase,
    sendOtpUseCase: appContainer.sendOtpUseCase,
    verifyOtpUseCase: appContainer.verifyOtpUseCase,
    syncGuestProgressUseCase: appContainer.syncGuestProgressUseCase,
    authRepository: appContainer.authRepository,
    onEffect: handleEffect,
  });

  return <SubscriptionScreen uiState={uiState} onIntent={processIntent} />;
}

export default SubscriptionRoute;
