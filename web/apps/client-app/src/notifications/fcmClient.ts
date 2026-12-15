import type { FirebaseApp } from 'firebase/app';

/** Public Firebase web config of project `aispeaking-132a3` (not a secret). */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBixaaHlw2PcUHuFqFTni5R09fs4jECEn4',
  projectId: 'aispeaking-132a3',
  messagingSenderId: '160657659274',
  storageBucket: 'aispeaking-132a3.firebasestorage.app',
  appId: '1:160657659274:web:332012813a23198cfc6473',
  authDomain: 'aispeaking-132a3.firebaseapp.com',
} as const;

export const SERVICE_WORKER_URL = '/app/sw.js';
export const SERVICE_WORKER_SCOPE = '/app/';

async function getFirebaseApp(): Promise<FirebaseApp> {
  const { initializeApp, getApps } = await import('firebase/app');
  return getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
}

/** Registers (or reuses) the single `/app/` service worker and waits until it is active. */
export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register(SERVICE_WORKER_URL, {
      scope: SERVICE_WORKER_SCOPE,
    });
    if (registration.active) return registration;
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

/**
 * Returns the FCM registration token for this browser, or `null` when FCM is unsupported,
 * permission is not granted, or the token could not be created.
 */
export async function getFcmToken(): Promise<string | null> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null;
  try {
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) return null;
    const registration = await ensureServiceWorker();
    if (!registration) return null;
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    const options = {
      ...(typeof vapidKey === 'string' && vapidKey.trim() ? { vapidKey: vapidKey.trim() } : {}),
      serviceWorkerRegistration: registration,
    };
    const messaging = getMessaging(await getFirebaseApp());
    try {
      const token = await getToken(messaging, options);
      return token || null;
    } catch {
      // If a stale PushSubscription exists from an older VAPID key, clear it and retry once.
      const existingSub = await registration.pushManager.getSubscription().catch(() => null);
      if (existingSub) {
        await existingSub.unsubscribe().catch(() => false);
        const retriedToken = await getToken(messaging, options);
        return retriedToken || null;
      }
      return null;
    }
  } catch {
    return null;
  }
}
