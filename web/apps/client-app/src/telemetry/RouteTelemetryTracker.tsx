import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { logScreenView } from './telemetry.js';

/**
 * Tracks route transitions and sends `screen_view` telemetry to Firebase
 * (native Crashlytics + Analytics on Capacitor Android, Analytics on Web).
 */
export function RouteTelemetryTracker() {
  const { pathname } = useLocation();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    logScreenView(pathname);
  }, [pathname]);

  return null;
}
