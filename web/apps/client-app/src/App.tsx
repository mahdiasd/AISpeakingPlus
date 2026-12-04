import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AppLoadingView } from '@aispeaking/ui';
import { useThemeSync } from './theme/useThemeMode.js';

const SplashRoute = lazy(() => import('./routes/SplashRoute.js'));
const IntroRoute = lazy(() => import('./routes/IntroRoute.js'));
const LoginRoute = lazy(() => import('./routes/LoginRoute.js'));
const HomeRoute = lazy(() => import('./routes/HomeRoute.js'));
const StageListRoute = lazy(() => import('./routes/StageListRoute.js'));
const LeaderboardRoute = lazy(() => import('./routes/LeaderboardRoute.js'));
const LeitnerRoute = lazy(() => import('./routes/LeitnerRoute.js'));
const ProfileRoute = lazy(() => import('./routes/ProfileRoute.js'));
const SubscriptionRoute = lazy(() => import('./routes/SubscriptionRoute.js'));
const PaymentResultRoute = lazy(() => import('./routes/PaymentResultRoute.js'));
const PlacementTestPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.PlacementTestPlaceholderPage,
  })),
);
const ChatPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.ChatPlaceholderPage,
  })),
);

const LEGACY_PAYMENT_HASH_PREFIX = '#payment-result';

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

function RouteFallback() {
  return (
    <div style={{ width: '100%', minHeight: '100dvh', background: 'var(--splash-bg)' }}>
      <AppLoadingView />
    </div>
  );
}

export function App() {
  useThemeSync();

  return (
    <BrowserRouter basename="/app">
      <LegacyPaymentHashNormalizer />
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
          <Route path="/placement-test" element={<PlacementTestPlaceholderPage />} />
          <Route path="/leitner" element={<LeitnerRoute />} />
          <Route path="/chat/:stageId" element={<ChatPlaceholderPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
