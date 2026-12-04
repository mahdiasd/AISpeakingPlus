import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LeitnerScreen,
  useLeitnerController,
  type LeitnerEffect,
} from '@aispeaking/feature-leitner';
import { appContainer } from '../di/container.js';

export function LeitnerRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: LeitnerEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/home');
          break;
        case 'NAVIGATE_TO_LOGIN':
          navigate('/login');
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useLeitnerController({
    getLeitnerCardsUseCase: appContainer.getLeitnerCardsUseCase,
    getLeitnerStatsUseCase: appContainer.getLeitnerStatsUseCase,
    lookupDictionaryUseCase: appContainer.lookupDictionaryUseCase,
    addLeitnerCardUseCase: appContainer.addLeitnerCardUseCase,
    deleteLeitnerCardUseCase: appContainer.deleteLeitnerCardUseCase,
    reviewLeitnerCardUseCase: appContainer.reviewLeitnerCardUseCase,
    getLeitnerReminderUseCase: appContainer.getLeitnerReminderUseCase,
    setLeitnerReminderUseCase: appContainer.setLeitnerReminderUseCase,
    authRepository: appContainer.authRepository,
    onEffect: handleEffect,
  });

  return <LeitnerScreen uiState={uiState} onIntent={processIntent} />;
}

export default LeitnerRoute;
