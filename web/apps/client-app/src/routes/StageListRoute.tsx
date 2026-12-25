import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  StageListScreen,
  useStageListController,
  type StageListEffect,
} from '@aispeaking/feature-stage-list';
import { appContainer } from '../di/container.js';
import { logEvent } from '../telemetry/telemetry.js';

export function StageListRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: StageListEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/home');
          break;
        case 'NAVIGATE_TO_CHAT':
          navigate(`/chat/${encodeURIComponent(effect.stageId)}`);
          break;
        case 'NAVIGATE_TO_SUBSCRIPTION':
          navigate('/subscription');
          break;
        case 'NAVIGATE_TO_LEADERBOARD':
          navigate('/leaderboard');
          break;
        case 'NAVIGATE_TO_LOGIN':
          navigate('/login');
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useStageListController({
    getStagesPageUseCase: appContainer.getStagesPageUseCase,
    getCurrentAccessTierUseCase: appContainer.getCurrentAccessTierUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return <StageListScreen uiState={uiState} onIntent={processIntent} />;
}

export default StageListRoute;
