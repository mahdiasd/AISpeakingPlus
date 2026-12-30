import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LeitnerScreen,
  useLeitnerController,
  type LeitnerEffect,
} from '@aispeaking/feature-leitner';
import { appContainer } from '../di/container.js';
import { appQueryClient, invalidateLeitnerHud } from '../query/queryClient.js';
import { syncLeitnerReminderSchedule } from '../notifications/leitnerReminderScheduler.js';
import { registerPushForCurrentUser } from '../notifications/pushRegistration.js';
import { requestNotificationAccess } from '../notifications/requestNotificationAccess.js';
import { openAccessDialog } from '../notifications/notificationAccess.js';
import {
  PWA_INSTALLED_EVENT,
  shouldSuggestAndroidInstall,
  triggerPwaInstall,
} from '../notifications/pwaInstall.js';
import { logEvent } from '../telemetry/telemetry.js';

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
    guideRepository: appContainer.guideRepository,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  useEffect(
    () => () => {
      void invalidateLeitnerHud(appQueryClient);
    },
    [],
  );

  useEffect(() => {
    if (uiState.isGuest || !uiState.reminder) return;
    syncLeitnerReminderSchedule(uiState.reminder, uiState.stats?.dueCards);
    if (uiState.reminder.enabled) {
      void registerPushForCurrentUser();
    }
  }, [uiState.isGuest, uiState.reminder, uiState.stats?.dueCards]);

  const [showInstallHint, setShowInstallHint] = useState(() => shouldSuggestAndroidInstall());

  useEffect(() => {
    const syncInstallHint = () => setShowInstallHint(shouldSuggestAndroidInstall());
    window.addEventListener(PWA_INSTALLED_EVENT, syncInstallHint);
    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    mediaQuery?.addEventListener?.('change', syncInstallHint);
    return () => {
      window.removeEventListener(PWA_INSTALLED_EVENT, syncInstallHint);
      mediaQuery?.removeEventListener?.('change', syncInstallHint);
    };
  }, []);
  const handleInstallApp = useCallback(() => {
    void (async () => {
      const outcome = await triggerPwaInstall();
      if (outcome === 'manual') {
        await openAccessDialog('install');
      }
    })();
  }, []);

  return <LeitnerScreen
      uiState={uiState}
      onIntent={processIntent}
      onRequestNotificationAccess={requestNotificationAccess}
      showInstallHint={showInstallHint}
      onInstallApp={handleInstallApp}
    />;
}

export default LeitnerRoute;
