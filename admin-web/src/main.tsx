import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { armScrollReveal } from './components/landing/Reveal';
import './index.css';

const container = document.getElementById('root')!;
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

const pathname = window.location.pathname;
const isPrerenderedRoute = pathname === '/' || pathname === '/terms' || pathname === '/terms/';

armScrollReveal();

if (isPrerenderedRoute && container.hasChildNodes()) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
