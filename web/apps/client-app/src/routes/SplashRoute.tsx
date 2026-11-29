import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SplashScreen,
  useSplashController,
  type SplashEffect,
} from '@aispeaking/feature-splash';
import { appContainer } from '../di/container.js';

export function SplashRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: SplashEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_TO_INTRO_VIDEO':
          navigate('/intro', { replace: true, state: { source: 'splash' } });
          break;
        case 'NAVIGATE_TO_MAIN':
          navigate('/home', { replace: true });
          break;
        case 'NAVIGATE_TO_LOGIN':
          navigate('/login', { replace: true });
          break;
        case 'NAVIGATE_ROUTE':
          navigate(`/${effect.route.replace(/^\/+/, '')}`, { replace: true });
          break;
        case 'OPEN_URL':
          if (typeof window !== 'undefined') {
            window.open(effect.url, '_blank', 'noopener,noreferrer');
          }
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useSplashController({
    getAppConfigUseCase: appContainer.getAppConfigUseCase,
    checkAuthStatusUseCase: appContainer.checkAuthStatusUseCase,
    hasSeenIntroVideoUseCase: appContainer.hasSeenIntroVideoUseCase,
    getActiveAnnouncementUseCase: appContainer.getActiveAnnouncementUseCase,
    suppressAnnouncementUseCase: appContainer.suppressAnnouncementUseCase,
    onEffect: handleEffect,
  });

  return <SplashScreen uiState={uiState} onIntent={processIntent} />;
}

export default SplashRoute;
