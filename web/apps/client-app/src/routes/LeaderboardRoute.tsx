import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LeaderboardScreen,
  useLeaderboardController,
  type LeaderboardEffect,
} from '@aispeaking/feature-leaderboard';
import { appContainer } from '../di/container.js';
import { logEvent } from '../telemetry/telemetry.js';

export function LeaderboardRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: LeaderboardEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/home');
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useLeaderboardController({
    getJourneyLeaderboardUseCase: appContainer.getJourneyLeaderboardUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: (event) => logEvent(event, { source: 'route' }),
  });

  return <LeaderboardScreen uiState={uiState} onIntent={processIntent} />;
}

export default LeaderboardRoute;
