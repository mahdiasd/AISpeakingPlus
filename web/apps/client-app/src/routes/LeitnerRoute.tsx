import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { isLeitnerCardDue } from '@aispeaking/domain/models/leitner';
import {
  LeitnerScreen,
  useLeitnerController,
  type LeitnerEffect,
} from '@aispeaking/feature-leitner';
import { appContainer } from '../di/container.js';
import { syncLeitnerReminderSchedule } from '../notifications/leitnerReminderScheduler.js';
import { registerPushForCurrentUser } from '../notifications/pushRegistration.js';
import { requestNotificationAccess } from '../notifications/requestNotificationAccess.js';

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

  const dueCount = useMemo(
    () => uiState.cards.filter((card) => isLeitnerCardDue(card)).length,
    [uiState.cards],
  );

  useEffect(() => {
    if (uiState.isGuest || !uiState.reminder) return;
    syncLeitnerReminderSchedule(uiState.reminder, dueCount);
    if (uiState.reminder.enabled) {
      void registerPushForCurrentUser();
    }
  }, [uiState.isGuest, uiState.reminder, dueCount]);

  return <LeitnerScreen
      uiState={uiState}
      onIntent={processIntent}
      onRequestNotificationAccess={requestNotificationAccess}
    />;
}

export default LeitnerRoute;
