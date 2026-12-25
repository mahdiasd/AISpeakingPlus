import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SESSION_EXPIRED_EVENT, shouldRedirectToLogin } from './sessionExpiry.js';
import { appQueryClient, clearAllQueriesOnLogout } from '../query/queryClient.js';
import { clearUserTelemetryOnLogout, logBreadcrumb } from '../telemetry/telemetry.js';

const MESSAGE = 'نشست تو منقضی شده؛ برای ادامه دوباره وارد شو.';
const AUTO_HIDE_MS = 10_000;

/**
 * Listens for a rejected (`401`) registered-user session: sends the user to the login screen and
 * shows an alert so the loss of the session is never silent.
 */
export function SessionExpiredHandler() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onExpired = () => {
      clearUserTelemetryOnLogout();
      logBreadcrumb('auth: session_expired');
      clearAllQueriesOnLogout(appQueryClient);
      setVisible(true);
      if (shouldRedirectToLogin(pathnameRef.current)) {
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [navigate]);

  useEffect(() => {
    if (!visible) return undefined;
    const timer = window.setTimeout(() => setVisible(false), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      dir="rtl"
      role="alert"
      data-testid="session-expired-banner"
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
        border: '1px solid color-mix(in srgb, #FF9F0A 55%, transparent)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
        color: 'var(--game-text-primary, #fff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        fontSize: '13px',
        fontWeight: 700,
      }}
    >
      <span>{MESSAGE}</span>
      <button
        type="button"
        aria-label="بستن"
        onClick={() => setVisible(false)}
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
