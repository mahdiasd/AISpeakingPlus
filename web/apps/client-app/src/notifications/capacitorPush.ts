import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import type { RegisterPushTokenUseCase } from '@aispeaking/domain';
import { LEITNER_REMINDER_EVENT, type LeitnerReminderEventDetail } from './leitnerReminderScheduler.js';
import { resolvePushRoute, type PushLinkData } from './pushDeepLink.js';
import { PUBLIC_PUSH_TOPIC } from './webPushManager.js';
import { logEvent, resolveScreenName } from '../telemetry/telemetry.js';

const NATIVE_REGISTERED_PUSH_KEY = 'aispeaking_native_registered_push_token';
let nativeTokenInFlight: Promise<boolean> | null = null;

function readNativeRegisteredKey(): string | null {
  try {
    return window.localStorage.getItem(NATIVE_REGISTERED_PUSH_KEY);
  } catch {
    return null;
  }
}

function writeNativeRegisteredKey(value: string): void {
  try {
    window.localStorage.setItem(NATIVE_REGISTERED_PUSH_KEY, value);
  } catch {
    // Ignore storage write errors.
  }
}

function waitForNativeFcmToken(timeoutMs = 10_000): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    let regHandle: PluginListenerHandle | null = null;
    let errHandle: PluginListenerHandle | null = null;

    const cleanup = () => {
      if (regHandle) void regHandle.remove();
      if (errHandle) void errHandle.remove();
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    }, timeoutMs);

    void PushNotifications.addListener('registration', (token) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(token.value);
    }).then((h) => {
      if (settled) void h.remove();
      else regHandle = h;
    });

    void PushNotifications.addListener('registrationError', () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    }).then((h) => {
      if (settled) void h.remove();
      else errHandle = h;
    });

    void PushNotifications.register().catch(() => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    });
  });
}

export function syncNativePushRegistration(
  registerPushTokenUseCase: RegisterPushTokenUseCase,
  userKey: string,
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(false);
  if (nativeTokenInFlight) return nativeTokenInFlight;

  nativeTokenInFlight = (async () => {
    let status = await PushNotifications.checkPermissions();
    if (status.receive === 'prompt' || status.receive === 'prompt-with-rationale') {
      status = await PushNotifications.requestPermissions();
    }
    if (status.receive !== 'granted') {
      return false;
    }

    const token = await waitForNativeFcmToken();
    if (!token) return false;

    const cacheKey = `${userKey}|${token}`;
    if (readNativeRegisteredKey() === cacheKey) return true;

    const result = await registerPushTokenUseCase.execute({
      token,
      platform: 'ANDROID',
      topic: PUBLIC_PUSH_TOPIC,
    });
    if (result.ok && result.data.success) {
      writeNativeRegisteredKey(cacheKey);
      return true;
    }
    return false;
  })().finally(() => {
    nativeTokenInFlight = null;
  });

  return nativeTokenInFlight;
}

export async function requestNativeNotificationAccess(): Promise<'granted' | 'denied'> {
  const pushPerm = await PushNotifications.requestPermissions();
  const localPerm = await LocalNotifications.requestPermissions();
  return pushPerm.receive === 'granted' || localPerm.display === 'granted'
    ? 'granted'
    : 'denied';
}

export function attachNativeNotificationListeners(
  navigate: (path: string) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  let cancelled = false;
  const handles: PluginListenerHandle[] = [];

  const registerHandle = (promise: Promise<PluginListenerHandle>) => {
    void promise.then((handle) => {
      if (cancelled) {
        void handle.remove();
      } else {
        handles.push(handle);
      }
    });
  };

  registerHandle(
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      const data = (notification.data ?? {}) as PushLinkData;
      const path =
        typeof window !== 'undefined'
          ? resolvePushRoute(data, window.location.origin)
          : null;
      window.dispatchEvent(
        new CustomEvent<LeitnerReminderEventDetail>(LEITNER_REMINDER_EVENT, {
          detail: {
            title: notification.title ?? 'AISpeaking',
            body: notification.body ?? '',
            path: path ?? undefined,
          },
        }),
      );
    }),
  );

  registerHandle(
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = (action.notification.data ?? {}) as PushLinkData;
      const path =
        typeof window !== 'undefined'
          ? resolvePushRoute(data, window.location.origin)
          : null;
      logEvent('notification_opened', {
        type: 'fcm',
        ...(path ? { target_screen: resolveScreenName(path) } : {}),
      });
      if (path) {
        navigate(path);
      }
    }),
  );

  registerHandle(
    LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const extra = action.notification.extra as { path?: string } | undefined;
      const targetPath = extra?.path || '/leitner';
      logEvent('notification_opened', {
        type: 'leitner_reminder',
        target_screen: resolveScreenName(targetPath),
      });
      navigate(targetPath);
    }),
  );

  return () => {
    cancelled = true;
    for (const handle of handles) {
      void handle.remove();
    }
  };
}
