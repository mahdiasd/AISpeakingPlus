import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@aispeaking/ui/styles/fonts.css';
import '@aispeaking/ui/styles/tokens.css';
import './index.css';
import { App } from './App.js';
import { initGlobalErrorTracking } from './telemetry/telemetry.js';

initGlobalErrorTracking();

const rootEl = document.getElementById('root');
if (rootEl) {
  rootEl.dataset.appBuild = 'bc762b6-2';
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
