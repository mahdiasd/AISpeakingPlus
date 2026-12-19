import { Capacitor } from '@capacitor/core';
import type { FirebaseApp } from 'firebase/app';
import type { Analytics } from 'firebase/analytics';
import { getDistributionChannel } from '../config/distribution.js';
import { FirebaseTelemetry } from '../native/firebaseTelemetryPlugin.js';

/** Public Firebase web config of project `aispeaking-132a3` (not a secret). */
const BASE_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBixaaHlw2PcUHuFqFTni5R09fs4jECEn4',
  projectId: 'aispeaking-132a3',
  messagingSenderId: '160657659274',
  storageBucket: 'aispeaking-132a3.firebasestorage.app',
  appId: '1:160657659274:web:332012813a23198cfc6473',
  authDomain: 'aispeaking-132a3.firebaseapp.com',
} as const;

export type TelemetryParamValue = string | number | boolean;
export type TelemetryParams = Readonly<Record<string, TelemetryParamValue>>;

export interface RecordErrorOptions {
  readonly source: string;
  readonly fatal?: boolean;
  readonly componentStack?: string | null;
}

const ERROR_DEDUPE_WINDOW_MS = 2_000;
const MAX_MESSAGE_LENGTH = 300;
const MAX_STACK_LENGTH = 2_000;

let analyticsPromise: Promise<Analytics | null> | null = null;
let globalHandlersInstalled = false;
let currentScreenName = 'splash';
let currentScreenPath = '/';
let lastErrorSignature = '';
let lastErrorAt = 0;

function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

const DEFAULT_MEASUREMENT_ID = 'G-HDL6NK4RVB';

function getMeasurementId(): string | null {
  const raw = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID;
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return DEFAULT_MEASUREMENT_ID;
}

async function getWebAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || isNativeAndroid()) return null;
  const measurementId = getMeasurementId();
  if (!measurementId) return null;

  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const [{ initializeApp, getApps }, { getAnalytics, isSupported }] = await Promise.all([
          import('firebase/app'),
          import('firebase/analytics'),
        ]);
        if (!(await isSupported())) return null;
        const app: FirebaseApp =
          getApps()[0] ??
          initializeApp({
            ...BASE_FIREBASE_CONFIG,
            measurementId,
          });
        return getAnalytics(app);
      } catch {
        return null;
      }
    })();
  }

  return analyticsPromise;
}

function sanitizeEventName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 40);
}

function sanitizeParams(params?: TelemetryParams): Record<string, TelemetryParamValue> {
  const clean: Record<string, TelemetryParamValue> = {};
  if (!params) return clean;
  for (const [rawKey, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const key = rawKey.trim().replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 40);
    if (!key) continue;
    clean[key] = typeof value === 'string' ? value.slice(0, 100) : value;
  }
  return clean;
}

export function resolveScreenName(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/') return 'splash';
  if (normalized === '/intro') return 'intro';
  if (normalized === '/login') return 'login';
  if (normalized === '/home' || normalized === '/main') return 'home';
  if (normalized === '/stages') return 'stages';
  if (normalized === '/leaderboard') return 'leaderboard';
  if (normalized === '/profile') return 'profile';
  if (normalized === '/subscription') return 'subscription';
  if (normalized === '/payment-result') return 'payment_result';
  if (normalized === '/placement-test') return 'placement_test';
  if (normalized === '/leitner') return 'leitner';
  if (normalized === '/chat' || normalized.startsWith('/chat/')) return 'chat';
  return normalized.replace(/^\//, '').replace(/[^a-zA-Z0-9_/-]/g, '_').slice(0, 64) || 'unknown';
}

export function normalizeError(error: unknown): {
  readonly message: string;
  readonly stack?: string;
} {
  if (error instanceof Error) {
    const message = (error.message || error.name || 'Error').slice(0, MAX_MESSAGE_LENGTH);
    const stack = error.stack ? error.stack.slice(0, MAX_STACK_LENGTH) : undefined;
    return { message, ...(stack ? { stack } : {}) };
  }
  if (typeof error === 'string') {
    return { message: error.slice(0, MAX_MESSAGE_LENGTH) };
  }
  try {
    return { message: JSON.stringify(error).slice(0, MAX_MESSAGE_LENGTH) };
  } catch {
    return { message: String(error).slice(0, MAX_MESSAGE_LENGTH) };
  }
}

export function logScreenView(pathname: string): void {
  const screenName = resolveScreenName(pathname);
  const screenPath = pathname || '/';
  currentScreenName = screenName;
  currentScreenPath = screenPath;

  const channel = getDistributionChannel();

  if (isNativeAndroid()) {
    void FirebaseTelemetry.logScreenView({
      screenName,
      screenPath,
      screenClass: screenName,
    }).catch(() => {});
    return;
  }

  void getWebAnalytics().then(async (analytics) => {
    if (!analytics) return;
    try {
      const { logEvent: fbLogEvent } = await import('firebase/analytics');
      fbLogEvent(analytics, 'screen_view', {
        firebase_screen: screenName,
        firebase_screen_class: screenName,
        screen_name: screenName,
        page_path: screenPath,
        distribution_channel: channel,
      });
    } catch {
      // Never throw from telemetry.
    }
  });
}

export function logEvent(name: string, params?: TelemetryParams): void {
  const eventName = sanitizeEventName(name);
  if (!eventName) return;
  const safeParams = sanitizeParams(params);

  if (isNativeAndroid()) {
    void FirebaseTelemetry.logEvent({
      name: eventName,
      params: safeParams,
    }).catch(() => {});
    return;
  }

  void getWebAnalytics().then(async (analytics) => {
    if (!analytics) return;
    try {
      const { logEvent: fbLogEvent } = await import('firebase/analytics');
      fbLogEvent(analytics, eventName, safeParams);
    } catch {
      // Never throw from telemetry.
    }
  });
}

export function logBreadcrumb(message: string): void {
  if (!isNativeAndroid()) return;
  void FirebaseTelemetry.logBreadcrumb({ message: message.slice(0, 500) }).catch(() => {});
}

export function setTelemetryUserId(userId: string | null): void {
  const normalized = userId?.trim() ?? '';
  if (isNativeAndroid()) {
    void FirebaseTelemetry.setUserId({ userId: normalized }).catch(() => {});
    return;
  }

  void getWebAnalytics().then(async (analytics) => {
    if (!analytics) return;
    try {
      const { setUserId } = await import('firebase/analytics');
      setUserId(analytics, normalized || null);
    } catch {
      // Never throw from telemetry.
    }
  });
}

export function recordError(error: unknown, options: RecordErrorOptions): void {
  const { message, stack } = normalizeError(error);
  const signature = `${options.source}:${currentScreenName}:${message}`;
  const now = Date.now();
  if (signature === lastErrorSignature && now - lastErrorAt < ERROR_DEDUPE_WINDOW_MS) {
    return;
  }
  lastErrorSignature = signature;
  lastErrorAt = now;

  const fullStack = [stack, options.componentStack].filter(Boolean).join('\n').slice(0, MAX_STACK_LENGTH);
  const fatal = Boolean(options.fatal);

  if (isNativeAndroid()) {
    void FirebaseTelemetry.recordException({
      message,
      ...(fullStack ? { stack: fullStack } : {}),
      source: options.source,
      screenName: currentScreenName,
      fatal,
    }).catch(() => {});
    return;
  }

  void getWebAnalytics().then(async (analytics) => {
    if (!analytics) return;
    try {
      const { logEvent: fbLogEvent } = await import('firebase/analytics');
      fbLogEvent(analytics, 'exception', {
        description: `[${options.source}] ${message}`.slice(0, 100),
        fatal,
        screen_name: currentScreenName,
        page_path: currentScreenPath,
        error_source: options.source.slice(0, 40),
        distribution_channel: getDistributionChannel(),
      });
    } catch {
      // Never throw from telemetry.
    }
  });
}

export function initGlobalErrorTracking(): void {
  if (typeof window === 'undefined' || globalHandlersInstalled) return;
  globalHandlersInstalled = true;

  if (isNativeAndroid()) {
    void FirebaseTelemetry.setCustomKey({
      key: 'distribution_channel',
      value: getDistributionChannel(),
    }).catch(() => {});
  }

  window.addEventListener('error', (event) => {
    recordError(event.error ?? event.message, {
      source: 'window_error',
      fatal: true,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    recordError(event.reason, {
      source: 'unhandled_rejection',
      fatal: false,
    });
  });
}
