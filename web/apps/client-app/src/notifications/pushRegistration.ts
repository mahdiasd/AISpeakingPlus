import { Capacitor } from '@capacitor/core';
import { appContainer } from '../di/container.js';
import { syncNativePushRegistration } from './capacitorPush.js';
import { syncWebPushRegistration } from './webPushManager.js';

let syncedUserKey: string | null = null;

/**
 * Registers this device/browser's FCM token for the signed-in user (and subscribes it to the
 * public topic). No-ops for guests, when permission is not granted, or once done for this user.
 */
export async function registerPushForCurrentUser(): Promise<boolean> {
  const { authRepository, registerPushTokenUseCase } = appContainer;
  if (!(await authRepository.isLoggedIn())) {
    syncedUserKey = null;
    return false;
  }
  const user = await authRepository.getCurrentUser();
  const userKey = user?.uid || 'user';
  if (syncedUserKey === userKey) return true;
  const ok = Capacitor.isNativePlatform()
    ? await syncNativePushRegistration(registerPushTokenUseCase, userKey)
    : await syncWebPushRegistration(registerPushTokenUseCase, userKey);
  if (ok) syncedUserKey = userKey;
  return ok;
}
