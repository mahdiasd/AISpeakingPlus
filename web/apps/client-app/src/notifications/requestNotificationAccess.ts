import { Capacitor } from '@capacitor/core';
import { requestNativeNotificationAccess } from './capacitorPush.js';
import { openAccessDialog, type NotificationAccessOutcome } from './notificationAccess.js';
import { getNotificationPermission, getPushSupport } from './pushEnvironment.js';
import { registerPushForCurrentUser } from './pushRegistration.js';
import { getTelemetryPlatform, logEvent } from '../telemetry/telemetry.js';

/**
 * Entry point used by the reminder sheet: decides which dialog (if any) to show and returns
 * the final outcome. The actual `Notification.requestPermission()` call happens inside the
 * dialog's confirm click handler so Safari treats it as a user gesture.
 */
export async function requestNotificationAccess(): Promise<NotificationAccessOutcome> {
  if (Capacitor.isNativePlatform()) {
    const outcome = await requestNativeNotificationAccess();
    logEvent('notification_permission_result', {
      status: outcome,
      platform: getTelemetryPlatform(),
    });
    if (outcome === 'granted') {
      void registerPushForCurrentUser();
    }
    return outcome;
  }

  const support = getPushSupport();
  if (support === 'needs-install') return openAccessDialog('install');
  if (support === 'unsupported') return openAccessDialog('unsupported');

  const permission = getNotificationPermission();
  if (permission === 'granted') {
    void registerPushForCurrentUser();
    return 'granted';
  }
  if (permission === 'denied') return openAccessDialog('blocked');
  return openAccessDialog('explain');
}
