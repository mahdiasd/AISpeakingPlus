import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StorageKeys } from '@aispeaking/api';
import '@aispeaking/ui/styles/fonts.css';
import '@aispeaking/ui/styles/tokens.css';
import './index.css';
import { App } from './App.js';
import { notifyOtaAppReady } from './native/otaUpdater.js';
import { initNativeSmsOtpBridge } from './native/smsOtp.js';
import { initGlobalErrorTracking, initTelemetrySession } from './telemetry/telemetry.js';

initGlobalErrorTracking();
initNativeSmsOtpBridge();
void notifyOtaAppReady();

let initialAuthState: 'guest' | 'authenticated' = 'guest';
try {
  if (window.localStorage.getItem(StorageKeys.TOKEN)) {
    initialAuthState = 'authenticated';
  }
} catch {
  // Ignore storage access errors during boot.
}
initTelemetrySession(initialAuthState);

const rootEl = document.getElementById('root');
if (rootEl) {
  rootEl.dataset.appBuild = 'bc762b6-2';
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
