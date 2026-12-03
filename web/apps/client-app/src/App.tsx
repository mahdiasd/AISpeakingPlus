import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLoadingView } from '@aispeaking/ui';
import { useThemeSync } from './theme/useThemeMode.js';

const SplashRoute = lazy(() => import('./routes/SplashRoute.js'));
const IntroRoute = lazy(() => import('./routes/IntroRoute.js'));
const LoginRoute = lazy(() => import('./routes/LoginRoute.js'));
const HomeRoute = lazy(() => import('./routes/HomeRoute.js'));
const StageListRoute = lazy(() => import('./routes/StageListRoute.js'));
const LeaderboardRoute = lazy(() => import('./routes/LeaderboardRoute.js'));

const ProfileRoute = lazy(() => import('./routes/ProfileRoute.js'));
const SubscriptionPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.SubscriptionPlaceholderPage,
  })),
);
const PlacementTestPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.PlacementTestPlaceholderPage,
  })),
);
const LeitnerPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.LeitnerPlaceholderPage,
  })),
);
const ChatPlaceholderPage = lazy(() =>
  import('./routes/PlaceholderScreens.js').then((m) => ({
    default: m.ChatPlaceholderPage,
  })),
);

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
          <Route path="/subscription" element={<SubscriptionPlaceholderPage />} />
          <Route path="/placement-test" element={<PlacementTestPlaceholderPage />} />
          <Route path="/leitner" element={<LeitnerPlaceholderPage />} />
          <Route path="/chat/:stageId" element={<ChatPlaceholderPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
