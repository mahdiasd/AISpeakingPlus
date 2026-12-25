import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LoginScreen,
  useLoginController,
  type LoginEffect,
} from '@aispeaking/feature-auth';
import { appContainer } from '../di/container.js';
import { openExternalUrl } from '../native/openExternalUrl.js';
import { appQueryClient, invalidateAfterAuthChange } from '../query/queryClient.js';
import { logBreadcrumb, logEvent, setUserProperty } from '../telemetry/telemetry.js';

export function LoginRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: LoginEffect) => {
      switch (effect.type) {
        case 'LOGIN_SUCCESS':
          setUserProperty('auth_state', 'authenticated');
          logBreadcrumb('auth: login_success');
          void invalidateAfterAuthChange(appQueryClient);
          break;
        case 'NAVIGATE_TO_MAIN':
          navigate('/home', { replace: true });
          break;
      }
    },
    [navigate],
  );

  const handleNavigateBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/home', { replace: true });
    }
  }, [navigate]);

  const { uiState, processIntent } = useLoginController({
    sendOtpUseCase: appContainer.sendOtpUseCase,
    verifyOtpUseCase: appContainer.verifyOtpUseCase,
    syncGuestProgressUseCase: appContainer.syncGuestProgressUseCase,
    authRepository: appContainer.authRepository,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return (
    <LoginScreen
      uiState={uiState}
      onIntent={processIntent}
      onNavigateBack={handleNavigateBack}
      onOpenExternalUrl={(url) => void openExternalUrl(url)}
    />
  );
}

export default LoginRoute;
