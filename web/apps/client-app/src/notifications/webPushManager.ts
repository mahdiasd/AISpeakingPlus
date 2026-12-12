import type { RegisterPushTokenUseCase } from '@aispeaking/domain';

const WEB_PUSH_TOKEN_KEY = 'aispeaking_web_push_token';
const REGISTERED_PUSH_TOKEN_KEY = 'aispeaking_registered_push_token';
const DEFAULT_TOPIC = 'AISpeakingPublic';

function getOrCreateFallbackWebToken(): string {
  try {
    const existing = window.localStorage.getItem(WEB_PUSH_TOKEN_KEY);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `web:${crypto.randomUUID()}`
        : `web:${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(WEB_PUSH_TOKEN_KEY, generated);
    return generated;
  } catch {
    return `web:${Date.now()}`;
  }
}

async function resolvePushToken(
  registration: ServiceWorkerRegistration | null,
): Promise<string> {
  if (registration && 'pushManager' in registration) {
    try {
      const existingSub = await registration.pushManager.getSubscription();
      if (existingSub?.endpoint) {
        return existingSub.endpoint;
      }
    } catch {
      // Fallback to stable per-browser token below.
    }
  }
  return getOrCreateFallbackWebToken();
}

export async function syncWebPushRegistration(
  registerPushTokenUseCase: RegisterPushTokenUseCase,
): Promise<void> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return;
  }

  let registration: ServiceWorkerRegistration | null = null;
  if ('serviceWorker' in navigator) {
    try {
      registration = await navigator.serviceWorker.register('/app/sw.js', {
        scope: '/app/',
      });
    } catch {
      registration = null;
    }
  }

  if (Notification.permission !== 'granted') {
    return;
  }

  const token = await resolvePushToken(registration);
  try {
    const lastRegistered = window.localStorage.getItem(REGISTERED_PUSH_TOKEN_KEY);
    if (lastRegistered === token) {
      return;
    }
  } catch {
    // Ignore storage read errors.
  }

  const result = await registerPushTokenUseCase.execute({
    token,
    platform: 'web',
    topic: DEFAULT_TOPIC,
  });

  if (result.ok && result.data.success) {
    try {
      window.localStorage.setItem(REGISTERED_PUSH_TOKEN_KEY, token);
    } catch {
      // Ignore storage write errors.
    }
  }
}
