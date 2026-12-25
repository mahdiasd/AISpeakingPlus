import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { attachNativeNotificationListeners } from './capacitorPush.js';
import { registerPushForCurrentUser } from './pushRegistration.js';
import { LEITNER_REMINDER_EVENT, type LeitnerReminderEventDetail } from './leitnerReminderScheduler.js';
import { logEvent, resolveScreenName } from '../telemetry/telemetry.js';

/** Message the service worker posts to an open page. */
interface ServiceWorkerPushMessage {
  readonly type: 'AISPEAKING_PUSH_NAVIGATE' | 'AISPEAKING_PUSH_RECEIVED';
  readonly title?: string;
  readonly body?: string;
  readonly path?: string | null;
}

/**
 * - Registers the FCM token whenever the signed-in user / route changes (permission granted).
 * - Opens the route a tapped notification points to.
 * - Surfaces pushes received while the app is in the foreground as the in-app banner.
 */
export function PushBridge() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    void registerPushForCurrentUser();
  }, [pathname]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      return attachNativeNotificationListeners(navigate);
    }
    if (!('serviceWorker' in navigator)) return undefined;
    const onMessage = (event: MessageEvent<ServiceWorkerPushMessage>) => {
      const message = event.data;
      if (!message || typeof message !== 'object') return;
      if (message.type === 'AISPEAKING_PUSH_NAVIGATE' && message.path) {
        logEvent('notification_opened', {
          type: 'fcm',
          target_screen: resolveScreenName(message.path),
        });
        navigate(message.path);
      } else if (message.type === 'AISPEAKING_PUSH_RECEIVED') {
        window.dispatchEvent(
          new CustomEvent<LeitnerReminderEventDetail>(LEITNER_REMINDER_EVENT, {
            detail: {
              title: message.title ?? 'AISpeaking',
              body: message.body ?? '',
              path: message.path ?? undefined,
            },
          }),
        );
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);

  return null;
}
