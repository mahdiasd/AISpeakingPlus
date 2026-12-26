import { Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AppLoadingView } from '@aispeaking/ui';
import { appQueryClient } from './query/queryClient.js';
import SplashRoute from './routes/SplashRoute.js';
import { AppErrorBoundary, lazyWithRetry } from './components/AppErrorBoundary.js';
import {
  LEITNER_REMINDER_EVENT,
  type LeitnerReminderEventDetail,
} from './notifications/leitnerReminderScheduler.js';
import { ensureServiceWorker } from './notifications/fcmClient.js';
import { initPwaInstallListener } from './notifications/pwaInstall.js';
import { SessionExpiredHandler } from './auth/SessionExpiredHandler.js';
import { useThemeSync } from './theme/useThemeMode.js';
import { PushBridge } from './notifications/PushBridge.js';
import { NotificationAccessDialog } from './components/NotificationAccessDialog.js';
import { OtaUpdateManager } from './components/MandatoryOtaDialog.js';
import { SubscriptionSyncManager } from './native/SubscriptionSyncManager.js';
import { VpnWarningBanner } from './components/VpnWarningBanner.js';
import { getRouterBasename, isCapacitorDistribution } from './config/distribution.js';
import { CapacitorBackHandler } from './native/CapacitorBackHandler.js';
import { RouteTelemetryTracker } from './telemetry/RouteTelemetryTracker.js';

const IntroRoute = lazyWithRetry(() => import('./routes/IntroRoute.js'));
const LoginRoute = lazyWithRetry(() => import('./routes/LoginRoute.js'));
const HomeRoute = lazyWithRetry(() => import('./routes/HomeRoute.js'));
const StageListRoute = lazyWithRetry(() => import('./routes/StageListRoute.js'));
const LeaderboardRoute = lazyWithRetry(() => import('./routes/LeaderboardRoute.js'));
const LeitnerRoute = lazyWithRetry(() => import('./routes/LeitnerRoute.js'));
const ProfileRoute = lazyWithRetry(() => import('./routes/ProfileRoute.js'));
const SubscriptionRoute = lazyWithRetry(() => import('./routes/SubscriptionRoute.js'));
const PaymentResultRoute = lazyWithRetry(() => import('./routes/PaymentResultRoute.js'));
const ChatRoute = lazyWithRetry(() => import('./routes/ChatRoute.js'));
const PlacementTestRoute = lazyWithRetry(() => import('./routes/PlacementTestRoute.js'));

const LEGACY_PAYMENT_HASH_PREFIX = '#payment-result';

function normalizeLegacyPaymentHashSynchronously() {
  if (typeof window === 'undefined') return;
  const { hash } = window.location;
  if (!hash.startsWith(LEGACY_PAYMENT_HASH_PREFIX)) return;
  const query = hash.slice(LEGACY_PAYMENT_HASH_PREFIX.length);
  const basename = getRouterBasename().replace(/\/+$/, '');
  window.history.replaceState(window.history.state, '', `${basename}/payment-result${query}`);
}

normalizeLegacyPaymentHashSynchronously();

/**
 * Normalizes legacy `#payment-result?...` hash callbacks (from cached ZarinPal redirects)
 * onto the clean BrowserRouter `/payment-result?...` route.
 */
function LegacyPaymentHashNormalizer() {
  const navigate = useNavigate();

  useEffect(() => {
    const { hash } = window.location;
    if (!hash.startsWith(LEGACY_PAYMENT_HASH_PREFIX)) return;
    const query = hash.slice(LEGACY_PAYMENT_HASH_PREFIX.length);
    navigate(`/payment-result${query}`, { replace: true });
  }, [navigate]);

  return null;
}

function LeitnerReminderBanner() {
  const navigate = useNavigate();
  const [banner, setBanner] = useState<LeitnerReminderEventDetail | null>(null);

  useEffect(() => {
    const onReminder = (event: Event) => {
      const customEvent = event as CustomEvent<LeitnerReminderEventDetail>;
      if (customEvent.detail) {
        setBanner(customEvent.detail);
      }
    };
    window.addEventListener(LEITNER_REMINDER_EVENT, onReminder);
    return () => window.removeEventListener(LEITNER_REMINDER_EVENT, onReminder);
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 10_000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  if (!banner) return null;

  return (
    <div
      dir="rtl"
      role="status"
      data-testid="leitner-reminder-banner"
      style={{
        position: 'fixed',
        top: 'calc(16px + env(safe-area-inset-top, 0px))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        width: 'min(92vw, 400px)',
        padding: '12px 16px',
        borderRadius: '18px',
        background: 'var(--ai-hud-glass-bg, rgba(20, 24, 34, 0.92))',
        backdropFilter: 'blur(16px) saturate(1.6)',
        WebkitBackdropFilter: 'blur(16px) saturate(1.6)',
        border: '1px solid var(--ai-hud-glass-border, rgba(255, 255, 255, 0.14))',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
        color: 'var(--game-text-primary, #fff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <button
        type="button"
        onClick={() => {
          setBanner(null);
          navigate(banner.path ?? '/leitner');
        }}
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          margin: 0,
          color: 'inherit',
          textAlign: 'right',
          cursor: 'pointer',
          flex: 1,
        }}
      >
        <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '2px' }}>{banner.title}</div>
        <div style={{ fontSize: '12px', opacity: 0.85 }}>{banner.body}</div>
      </button>
      <button
        type="button"
        aria-label="بستن یادآور"
        onClick={() => setBanner(null)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'inherit',
          fontSize: '18px',
          lineHeight: 1,
          cursor: 'pointer',
          padding: '4px',
        }}
      >
        ×
      </button>
    </div>
  );
}

function RouteFallback() {
  return (
    <div style={{ width: '100%', minHeight: '100dvh', background: 'var(--splash-bg)' }}>
      <AppLoadingView />
    </div>
  );
}

export function App() {
  useThemeSync();

  useEffect(() => {
    if (isCapacitorDistribution()) return;
    void ensureServiceWorker();
    initPwaInstallListener();
  }, []);

  return (
    <QueryClientProvider client={appQueryClient}>
      <BrowserRouter basename={getRouterBasename()}>
        <RouteTelemetryTracker />
        <CapacitorBackHandler />
        <LegacyPaymentHashNormalizer />
        <VpnWarningBanner />
        <LeitnerReminderBanner />
        <SessionExpiredHandler />
        <PushBridge />
        <NotificationAccessDialog />
        <OtaUpdateManager />
        <SubscriptionSyncManager />
        <AppErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<SplashRoute />} />
              <Route path="/intro" element={<IntroRoute />} />
              <Route path="/login" element={<LoginRoute />} />
              <Route path="/home" element={<HomeRoute />} />
              <Route path="/main" element={<Navigate to="/home" replace />} />
              <Route path="/stages" element={<StageListRoute />} />
              <Route path="/leaderboard" element={<LeaderboardRoute />} />
              <Route path="/profile" element={<ProfileRoute />} />
              <Route path="/subscription" element={<SubscriptionRoute />} />
              <Route path="/payment-result" element={<PaymentResultRoute />} />
              <Route path="/placement-test" element={<PlacementTestRoute />} />
              <Route path="/leitner" element={<LeitnerRoute />} />
              <Route path="/chat/:stageId" element={<ChatRoute />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
