import { isAndroidDevice, isNativeApp, isStandaloneDisplay } from './pushEnvironment.js';
import { getTelemetryPlatform, logEvent } from '../telemetry/telemetry.js';

export const PWA_INSTALLED_EVENT = 'aispeaking:pwa-installed';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listenerAttached = false;
let installedInSession = false;

/** Testing helper to reset module-level PWA install state. */
export function __resetPwaInstallStateForTests(): void {
  deferredPrompt = null;
  listenerAttached = false;
  installedInSession = false;
}

/** Captures the browser's `beforeinstallprompt` event so Android users can install in one tap. */
export function initPwaInstallListener(): void {
  if (listenerAttached || typeof window === 'undefined' || isNativeApp()) return;
  listenerAttached = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    logEvent('pwa_install_prompt_shown', { platform: getTelemetryPlatform() });
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedInSession = true;
    window.dispatchEvent(new Event(PWA_INSTALLED_EVENT));
    logEvent('pwa_install_accepted', { platform: getTelemetryPlatform() });
  });
}

/** True on Android browsers when the app is not yet running in Capacitor or standalone/installed mode. */
export function shouldSuggestAndroidInstall(): boolean {
  if (isNativeApp() || installedInSession || isStandaloneDisplay()) return false;
  return isAndroidDevice();
}

/** Triggers the native install prompt if captured, or returns `'manual'` for menu instructions. */
export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'manual'> {
  if (!deferredPrompt) return 'manual';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      installedInSession = true;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(PWA_INSTALLED_EVENT));
      }
    }
    logEvent(
      outcome === 'accepted' ? 'pwa_install_accepted' : 'pwa_install_dismissed',
      { platform: getTelemetryPlatform() },
    );
    return outcome;
  } catch {
    return 'manual';
  }
}
