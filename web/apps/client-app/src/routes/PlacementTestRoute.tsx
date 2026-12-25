import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlacementTestScreen,
  usePlacementTestController,
  type PlacementTestEffect,
} from '@aispeaking/feature-placement';
import { queryKeys } from '@aispeaking/domain';
import { appContainer } from '../di/container.js';
import { appQueryClient } from '../query/queryClient.js';
import { logEvent, setUserProperty } from '../telemetry/telemetry.js';

export function PlacementTestRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: PlacementTestEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/profile');
          break;
        case 'FINISHED':
          if (effect.assignedLevel) {
            setUserProperty('language_level', effect.assignedLevel);
          }
          void Promise.all([
            appQueryClient.invalidateQueries({ queryKey: queryKeys.user.profile }),
            appQueryClient.invalidateQueries({ queryKey: queryKeys.home.all }),
            appQueryClient.invalidateQueries({ queryKey: queryKeys.stages.all }),
          ]);
          // Result view is rendered automatically by PlacementTestScreen
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = usePlacementTestController({
    getPlacementQuestionsUseCase: appContainer.getPlacementQuestionsUseCase,
    submitPlacementTestUseCase: appContainer.submitPlacementTestUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return <PlacementTestScreen uiState={uiState} onIntent={processIntent} />;
}

export default PlacementTestRoute;
