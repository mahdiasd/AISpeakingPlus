export type PushSupport = 'supported' | 'needs-install' | 'unsupported';

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return false;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  // iPadOS 13+ reports itself as a Mac with touch support.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches)
  );
}

/**
 * iOS/iPadOS Safari only exposes Web Push to sites added to the Home Screen, so a plain
 * Safari tab reports `needs-install` even though `Notification` may not exist there.
 */
export function getPushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIosDevice() && !isStandaloneDisplay()) return 'needs-install';
  const hasApis =
    'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  return hasApis ? 'supported' : 'unsupported';
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}
