import type { RegisterPushTokenUseCase } from '@aispeaking/domain';
import { getFcmToken } from './fcmClient.js';
import { getNotificationPermission, getPushSupport } from './pushEnvironment.js';

const REGISTERED_PUSH_KEY = 'aispeaking_registered_push_token';
/** Every user joins this FCM topic; the backend broadcasts announcements to it. */
export const PUBLIC_PUSH_TOPIC = 'AISpeakingPublic';

let inFlight: Promise<boolean> | null = null;

function readRegisteredKey(): string | null {
  try {
    return window.localStorage.getItem(REGISTERED_PUSH_KEY);
  } catch {
    return null;
  }
}

function writeRegisteredKey(value: string): void {
  try {
    window.localStorage.setItem(REGISTERED_PUSH_KEY, value);
  } catch {
    // Ignore storage write errors.
  }
}

/**
 * Obtains the browser's FCM token (requires granted permission) and registers it with the
 * backend under the public topic, bound to [userKey] so a guest -> login switch re-registers.
 * Returns `true` when the backend has this token for this user.
 */
export function syncWebPushRegistration(
  registerPushTokenUseCase: RegisterPushTokenUseCase,
  userKey: string,
): Promise<boolean> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    if (getPushSupport() !== 'supported' || getNotificationPermission() !== 'granted') {
      return false;
    }
    const token = await getFcmToken();
    if (!token) return false;

    const cacheKey = `${userKey}|${token}`;
    if (readRegisteredKey() === cacheKey) return true;

    const result = await registerPushTokenUseCase.execute({
      token,
      platform: 'web',
      topic: PUBLIC_PUSH_TOPIC,
    });
    if (result.ok && result.data.success) {
      writeRegisteredKey(cacheKey);
      return true;
    }
    return false;
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
