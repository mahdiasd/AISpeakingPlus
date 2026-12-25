import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  HomeScreen,
  useHomeController,
  type HomeEffect,
} from '@aispeaking/feature-home';
import { appContainer } from '../di/container.js';
import { logEvent } from '../telemetry/telemetry.js';

export function HomeRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStageId = searchParams.get('stageId');

  const handleEffect = useCallback(
    (effect: HomeEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_TO_CHAT':
          navigate(`/chat/${encodeURIComponent(effect.stageId)}`);
          break;
        case 'NAVIGATE_TO_STAGES_LIST':
          navigate('/stages');
          break;
        case 'NAVIGATE_TO_PROFILE':
          navigate('/profile');
          break;
        case 'NAVIGATE_TO_SUBSCRIPTION':
          navigate('/subscription');
          break;
        case 'NAVIGATE_TO_LEADERBOARD':
          navigate('/leaderboard');
          break;
        case 'NAVIGATE_TO_LEITNER':
          navigate('/leitner');
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useHomeController({
    getHomeStagesUseCase: appContainer.getHomeStagesUseCase,
    getStageDetailUseCase: appContainer.getStageDetailUseCase,
    getCurrentAccessTierUseCase: appContainer.getCurrentAccessTierUseCase,
    checkSubscriptionStatusUseCase: appContainer.checkSubscriptionStatusUseCase,
    getDueCardsCountUseCase: appContainer.getDueCardsCountUseCase,
    sendOtpUseCase: appContainer.sendOtpUseCase,
    verifyOtpUseCase: appContainer.verifyOtpUseCase,
    syncGuestProgressUseCase: appContainer.syncGuestProgressUseCase,
    authRepository: appContainer.authRepository,
    guideRepository: appContainer.guideRepository,
    initialStageId,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return <HomeScreen uiState={uiState} onIntent={processIntent} />;
}

export default HomeRoute;
