import { Capacitor } from '@capacitor/core';
import { isCapacitorDistribution } from '../config/distribution.js';

export type PushSupport = 'supported' | 'needs-install' | 'unsupported';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform() || isCapacitorDistribution();
}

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

const STANDALONE_DISPLAY_MODES = [
  '(display-mode: standalone)',
  '(display-mode: fullscreen)',
  '(display-mode: minimal-ui)',
  '(display-mode: window-controls-overlay)',
] as const;

export function isStandaloneDisplay(): boolean {
  if (isNativeApp()) return true;
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }
  if (typeof window.matchMedia === 'function') {
    return STANDALONE_DISPLAY_MODES.some((query) => window.matchMedia(query).matches);
  }
  return false;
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
