import { Component, lazy, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { recordError } from '../telemetry/telemetry.js';

const CHUNK_RELOAD_STORAGE_KEY = 'aispeaking_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === 'ChunkLoadError') return true;
  return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    error.message,
  );
}

/**
 * Wraps React.lazy with a one-time automatic reload when a deployment removes
 * older hashed JS chunks while a user still has an open tab.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      try {
        window.sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
      } catch {
        // Ignore storage restrictions.
      }
      return mod;
    } catch (error: unknown) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        try {
          const lastAttemptRaw = window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
          const lastAttempt = lastAttemptRaw ? Number(lastAttemptRaw) : 0;
          const now = Date.now();
          if (!Number.isFinite(lastAttempt) || now - lastAttempt > CHUNK_RELOAD_COOLDOWN_MS) {
            window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Fall through to ErrorBoundary if sessionStorage is unavailable.
        }
      }
      throw error;
    }
  });
}

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly error: Error | null;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AppErrorBoundary]', error, info.componentStack);
    recordError(error, {
      source: 'react_error_boundary',
      fatal: true,
      componentStack: info.componentStack,
    });
  }

  private readonly handleReload = () => {
    window.location.reload();
  };

  private readonly handleRetry = () => {
    this.setState({ error: null });
  };

  private readonly handleGoHome = () => {
    window.location.assign('/app/');
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }

    const chunkError = isChunkLoadError(error);

    return (
      <main
        dir="rtl"
        role="alert"
        style={{
          minHeight: '100dvh',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: 'var(--splash-bg, #0d111c)',
          color: 'var(--game-text-primary, #ffffff)',
          fontFamily: 'Vazirmatn, sans-serif',
        }}
      >
        <div
          style={{
            width: 'min(92vw, 400px)',
            padding: '24px 20px',
            borderRadius: '24px',
            background: 'var(--ai-hud-glass-bg, rgba(20, 24, 34, 0.92))',
            border: '1px solid var(--ai-hud-glass-border, rgba(255, 255, 255, 0.14))',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.35)',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 10px' }}>
            {chunkError ? 'نسخه‌ی جدیدی از برنامه منتشر شده است' : 'خطایی در نمایش صفحه رخ داد'}
          </h1>
          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.7,
              margin: '0 0 20px',
              color: 'var(--game-text-secondary, rgba(255, 255, 255, 0.78))',
            }}
          >
            {chunkError
              ? 'برای دریافت فایل‌های جدید و ادامه‌ی استفاده، لطفاً صفحه را تازه‌سازی کنید.'
              : 'متأسفانه بارگذاری این بخش با مشکل روبه‌رو شد. می‌توانید دوباره تلاش کنید.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {chunkError ? (
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  minHeight: '44px',
                  padding: '0 20px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'var(--game-gold, #f59e0b)',
                  color: '#111827',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                تازه‌سازی صفحه
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={this.handleRetry}
                  style={{
                    minHeight: '44px',
                    padding: '0 18px',
                    borderRadius: '14px',
                    border: 'none',
                    background: 'var(--game-gold, #f59e0b)',
                    color: '#111827',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  تلاش دوباره
                </button>
                <button
                  type="button"
                  onClick={this.handleGoHome}
                  style={{
                    minHeight: '44px',
                    padding: '0 18px',
                    borderRadius: '14px',
                    border: '1px solid var(--ai-hud-glass-border, rgba(255, 255, 255, 0.2))',
                    background: 'transparent',
                    color: 'var(--game-text-primary, #ffffff)',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  صفحه‌ی اصلی
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }
}
