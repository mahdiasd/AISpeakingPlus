import { isAndroidDevice, isStandaloneDisplay } from './pushEnvironment.js';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listenerAttached = false;

/** Captures the browser's `beforeinstallprompt` event so Android users can install in one tap. */
export function initPwaInstallListener(): void {
  if (listenerAttached || typeof window === 'undefined') return;
  listenerAttached = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
  });
}

/** True on Android browsers when the app is not yet running in standalone/installed mode. */
export function shouldSuggestAndroidInstall(): boolean {
  return isAndroidDevice() && !isStandaloneDisplay();
}

/** Triggers the native install prompt if captured, or returns `'manual'` for menu instructions. */
export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'manual'> {
  if (!deferredPrompt) return 'manual';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    return outcome;
  } catch {
    return 'manual';
  }
}
