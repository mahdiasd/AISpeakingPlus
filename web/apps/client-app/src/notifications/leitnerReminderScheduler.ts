import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { parseLeitnerTime, type LeitnerReminder } from '@aispeaking/domain/models/leitner';

const LEITNER_LOCAL_NOTIFICATION_ID = 1001;

const REMINDER_STORAGE_KEY = 'aispeaking_leitner_reminder';
const LAST_FIRED_STORAGE_KEY = 'aispeaking_leitner_reminder_last_fired';

interface StoredReminderPayload {
  readonly reminderTime: string;
  readonly enabled: boolean;
  readonly dueCount?: number;
  readonly dueCountUpdatedAt?: number;
}

const DUE_COUNT_STALE_MS = 6 * 60 * 60 * 1000;

let activeTimeoutId: number | null = null;
let listenersAttached = false;

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeKey(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function readStoredReminder(): StoredReminderPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReminderPayload>;
    if (typeof parsed.reminderTime !== 'string' || typeof parsed.enabled !== 'boolean') {
      return null;
    }
    return {
      reminderTime: parsed.reminderTime,
      enabled: parsed.enabled,
      dueCount: typeof parsed.dueCount === 'number' ? parsed.dueCount : undefined,
      dueCountUpdatedAt:
        typeof parsed.dueCountUpdatedAt === 'number' ? parsed.dueCountUpdatedAt : undefined,
    };
  } catch {
    return null;
  }
}

function writeStoredReminder(payload: StoredReminderPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

function clearTimers(): void {
  if (typeof window === 'undefined') return;
  if (activeTimeoutId !== null) {
    window.clearTimeout(activeTimeoutId);
    activeTimeoutId = null;
  }
}

const handleVisibilityChange = (): void => {
  if (document.visibilityState === 'visible') {
    checkAndFireIfDue();
  }
};

const handleWindowFocus = (): void => {
  checkAndFireIfDue();
};

function attachGlobalListeners(): void {
  if (listenersAttached || typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }
  listenersAttached = true;
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('focus', handleWindowFocus);
}

function detachGlobalListeners(): void {
  if (!listenersAttached || typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }
  listenersAttached = false;
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('focus', handleWindowFocus);
}

export interface LeitnerReminderEventDetail {
  readonly title: string;
  readonly body: string;
  /** Router path (basename-relative) to open when the banner is tapped. Defaults to `/leitner`. */
  readonly path?: string;
}

export const LEITNER_REMINDER_EVENT = 'aispeaking:leitner-reminder';

export async function fireLeitnerReminderNotification(dueCount?: number): Promise<boolean> {
  if (typeof window === 'undefined') {
    return false;
  }

  const title = 'یادآور جعبه لایتنر';
  const body =
    dueCount !== undefined && dueCount > 0
      ? `${dueCount} کارت آماده مرور دارید. وقت مرور روزانه است!`
      : 'وقت مرور فلش‌کارت‌های امروزه! همین الان مرورت رو شروع کن.';

  const isTabVisible = typeof document !== 'undefined' && document.visibilityState === 'visible';
  if (isTabVisible || typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    window.dispatchEvent(
      new CustomEvent<LeitnerReminderEventDetail>(LEITNER_REMINDER_EVENT, {
        detail: { title, body },
      }),
    );
    return isTabVisible;
  }

  const options: NotificationOptions = {
    body,
    icon: '/app/android-chrome-192x192.png?v=2',
    badge: '/app/favicon-32x32.png?v=2',
    dir: 'rtl',
    lang: 'fa',
    tag: 'leitner-daily-reminder',
    data: { url: '/app/leitner' },
  };

  if ('serviceWorker' in navigator) {
    try {
      const registration =
        (await navigator.serviceWorker.getRegistration('/app/')) ??
        (await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), 1000)),
        ]));
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return true;
      }
    } catch {
      // Fallback to window Notification below.
    }
  }

  try {
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      if (!window.location.pathname.endsWith('/leitner')) {
        window.location.assign('/app/leitner');
      }
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

function resolveFreshDueCount(stored: StoredReminderPayload): number | undefined {
  if (stored.dueCount === undefined) return undefined;
  if (
    stored.dueCountUpdatedAt !== undefined &&
    Date.now() - stored.dueCountUpdatedAt > DUE_COUNT_STALE_MS
  ) {
    return undefined;
  }
  return stored.dueCount;
}

function checkAndFireIfDue(): void {
  const stored = readStoredReminder();
  if (!stored || !stored.enabled) return;

  const { hour, minute } = parseLeitnerTime(stored.reminderTime);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hour * 60 + minute;
  if (nowMinutes < targetMinutes) {
    return;
  }

  const firedKey = `${formatDateKey(now)}_${formatTimeKey(hour, minute)}`;
  try {
    if (window.localStorage.getItem(LAST_FIRED_STORAGE_KEY) === firedKey) {
      return;
    }
    window.localStorage.setItem(LAST_FIRED_STORAGE_KEY, firedKey);
  } catch {
    // Proceed even if localStorage is restricted.
  }

  void fireLeitnerReminderNotification(resolveFreshDueCount(stored));
}

function computeNextTriggerDelayMs(hour: number, minute: number, now: Date = new Date()): number {
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return Math.max(250, target.getTime() - now.getTime());
}

function scheduleNextRun(): void {
  clearTimers();
  const stored = readStoredReminder();
  if (!stored || !stored.enabled || typeof window === 'undefined') {
    return;
  }

  const { hour, minute } = parseLeitnerTime(stored.reminderTime);
  const delayMs = computeNextTriggerDelayMs(hour, minute);

  activeTimeoutId = window.setTimeout(() => {
    checkAndFireIfDue();
    scheduleNextRun();
  }, delayMs);

  attachGlobalListeners();
}

export function updateLeitnerReminderDueCount(dueCount: number): void {
  const stored = readStoredReminder();
  if (!stored) return;
  writeStoredReminder({
    ...stored,
    dueCount,
    dueCountUpdatedAt: Date.now(),
  });
}

async function syncNativeLocalNotification(
  reminder: LeitnerReminder | null,
  dueCount?: number,
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: LEITNER_LOCAL_NOTIFICATION_ID }],
    });
  } catch {
    // Ignore if no notification was scheduled yet.
  }

  if (!reminder?.enabled) return;

  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== 'granted') return;

    const { hour, minute } = parseLeitnerTime(reminder.reminderTime);
    const body =
      dueCount !== undefined && dueCount > 0
        ? `${dueCount} کارت آماده مرور دارید. وقت مرور روزانه است!`
        : 'وقت مرور فلش‌کارت‌های امروزه! همین الان مرورت رو شروع کن.';

    await LocalNotifications.schedule({
      notifications: [
        {
          id: LEITNER_LOCAL_NOTIFICATION_ID,
          title: 'یادآور جعبه لایتنر',
          body,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
          extra: { path: '/leitner' },
        },
      ],
    });
  } catch {
    // Ignore native scheduling failures gracefully.
  }
}

export function syncLeitnerReminderSchedule(
  reminder: LeitnerReminder | null,
  dueCount?: number,
): void {
  if (typeof window === 'undefined') return;
  void syncNativeLocalNotification(reminder, dueCount);

  if (!reminder) {
    clearTimers();
    detachGlobalListeners();
    return;
  }

  writeStoredReminder({
    reminderTime: reminder.reminderTime,
    enabled: reminder.enabled,
    dueCount,
    dueCountUpdatedAt: dueCount !== undefined ? Date.now() : undefined,
  });

  if (!reminder.enabled || Capacitor.isNativePlatform()) {
    clearTimers();
    detachGlobalListeners();
    return;
  }

  scheduleNextRun();
}

export function destroyLeitnerReminderScheduler(): void {
  clearTimers();
  detachGlobalListeners();
}

export function initLeitnerReminderSchedulerFromStorage(): void {
  if (typeof window === 'undefined') return;
  if (Capacitor.isNativePlatform()) return;
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => undefined);
  }
  const stored = readStoredReminder();
  if (stored?.enabled) {
    checkAndFireIfDue();
    scheduleNextRun();
  }
}
