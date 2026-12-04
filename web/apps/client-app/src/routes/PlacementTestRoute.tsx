import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlacementTestScreen,
  usePlacementTestController,
  type PlacementTestEffect,
} from '@aispeaking/feature-placement';
import { appContainer } from '../di/container.js';

export function PlacementTestRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: PlacementTestEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/profile');
          break;
        case 'FINISHED':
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
  });

  return <PlacementTestScreen uiState={uiState} onIntent={processIntent} />;
}

export default PlacementTestRoute;
