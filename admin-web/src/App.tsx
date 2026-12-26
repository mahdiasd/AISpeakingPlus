import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AppHomePage } from './pages/AppHomePage';
import { TermsPage } from './pages/TermsPage';

// Lazy-load admin providers & routes so public landing/terms visitors only download public code
const ThemeProvider = lazy(() =>
  import('./context/ThemeContext').then((m) => ({ default: m.ThemeProvider }))
);
const AuthProvider = lazy(() =>
  import('./context/AuthContext').then((m) => ({ default: m.AuthProvider }))
);
const ToastProvider = lazy(() =>
  import('./context/ToastContext').then((m) => ({ default: m.ToastProvider }))
);
const AdminLayout = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const StagesListPage = lazy(() =>
  import('./pages/StagesListPage').then((m) => ({ default: m.StagesListPage }))
);
const StageEditorPage = lazy(() =>
  import('./pages/StageEditorPage').then((m) => ({ default: m.StageEditorPage }))
);
const UsersPage = lazy(() =>
  import('./pages/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const PaymentsPage = lazy(() =>
  import('./pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage }))
);
const PromoCodesPage = lazy(() =>
  import('./pages/PromoCodesPage').then((m) => ({ default: m.PromoCodesPage }))
);
const AuditLogsPage = lazy(() =>
  import('./pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const VoiceLabPage = lazy(() =>
  import('./pages/VoiceLabPage').then((m) => ({ default: m.VoiceLabPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const AnnouncementsPage = lazy(() =>
  import('./pages/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage }))
);
const AppVersionConfigPage = lazy(() =>
  import('./pages/AppVersionConfigPage').then((m) => ({ default: m.AppVersionConfigPage }))
);

const PageFallback: React.FC = () => (
  <div className="min-h-screen bg-[#0B0F17] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
  </div>
);

const AdminProvidersShell: React.FC = () => (
  <Suspense fallback={<PageFallback />}>
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  </Suspense>
);

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Landing & Legal Routes (no admin JS/context overhead) */}
      <Route path="/" element={<AppHomePage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/terms/" element={<TermsPage />} />

      {/* Admin Routes isolated behind lazy providers */}
      <Route element={<AdminProvidersShell />}>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/login" element={<Navigate to="/admin/login" replace />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="stages" element={<StagesListPage />} />
          <Route path="stages/new" element={<StageEditorPage />} />
          <Route path="stages/:id" element={<StageEditorPage />} />
          <Route path="voice-lab" element={<VoiceLabPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="app-version" element={<AppVersionConfigPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="promo-codes" element={<PromoCodesPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
        </Route>

        {/* Legacy redirects */}
        <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/stages" element={<Navigate to="/admin/stages" replace />} />
        <Route path="/voice-lab" element={<Navigate to="/admin/voice-lab" replace />} />
        <Route path="/announcements" element={<Navigate to="/admin/announcements" replace />} />
        <Route path="/app-version" element={<Navigate to="/admin/app-version" replace />} />
        <Route path="/notifications" element={<Navigate to="/admin/notifications" replace />} />
        <Route path="/users" element={<Navigate to="/admin/users" replace />} />
        <Route path="/payments" element={<Navigate to="/admin/payments" replace />} />
        <Route path="/promo-codes" element={<Navigate to="/admin/promo-codes" replace />} />
        <Route path="/audit-logs" element={<Navigate to="/admin/audit-logs" replace />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => <AppRoutes />;

export default App;
