import { useCallback, useEffect, useRef, useState } from 'react';
import { GameButton, GameModal, GameText } from '@aispeaking/ui';
import {
  ACCESS_DIALOG_EVENT,
  type AccessDialogMode,
  type AccessDialogRequest,
  type NotificationAccessOutcome,
} from '../notifications/notificationAccess.js';
import { registerPushForCurrentUser } from '../notifications/pushRegistration.js';
import { isAndroidDevice } from '../notifications/pushEnvironment.js';
import { shouldSuggestAndroidInstall, triggerPwaInstall } from '../notifications/pwaInstall.js';
import { readStoredThemeMode, resolveTheme } from '../theme/useThemeMode.js';

interface DialogCopy {
  readonly title: string;
  readonly body: string;
  readonly stepsTitle?: string;
  readonly steps?: readonly string[];
}

const COPY: Readonly<Record<AccessDialogMode, DialogCopy>> = {
  explain: {
    title: 'فعال‌سازی یادآور نوتیفیکیشن',
    body: 'برای اینکه سر ساعت مشخص مرور فلش‌کارت‌هایت را یادآوری کنیم (حتی وقتی تب مرورگر بسته است)، نیاز به دسترسی اعلان مرورگر داریم.',
    stepsTitle: 'چطور فعالش کنم؟',
    steps: [
      'روی دکمه‌ی «فعال‌سازی اعلان» در پایین همین کادر بزن.',
      'در پنجره‌ی مرورگر، گزینه‌ی «Allow» (اجازه دادن) را انتخاب کن.',
      'بلافاصله بعد از تأیید، می‌توانی ساعت یادآور روزانه‌ات را تنظیم کنی.',
    ],
  },
  blocked: {
    title: 'اعلان‌ها مسدود شده‌اند',
    body: 'دسترسی اعلان برای این سایت بسته است و مرورگر اجازه‌ی درخواست دوباره نمی‌دهد. از تنظیمات مرورگر آن را فعال کن:',
    stepsTitle: 'مراحل فعال‌سازی در مرورگر',
    steps: [
      'روی قفل یا آیکون تنظیمات کنار آدرس سایت بزن.',
      'گزینه‌ی «Notifications» (اعلان‌ها) را روی «Allow» بگذار.',
      'صفحه را دوباره باز کن و ساعت یادآور را تنظیم کن.',
    ],
  },
  install: {
    title: 'ابتدا اپ را نصب کن',
    body: 'سافاری در آیفون و آیپد فقط به اپ‌های نصب‌شده اجازه‌ی ارسال اعلان می‌دهد. با این مراحل نصبش کن:',
    stepsTitle: 'مراحل نصب وب‌اپ',
    steps: [
      'در سافاری روی دکمه‌ی اشتراک‌گذاری (Share) بزن.',
      'گزینه‌ی «Add to Home Screen» را انتخاب کن.',
      'اپ را از صفحه‌ی اصلی گوشی باز کن و دوباره یادآور را فعال کن.',
    ],
  },
  unsupported: {
    title: 'اعلان پشتیبانی نمی‌شود',
    body: 'این مرورگر از اعلان‌ها پشتیبانی نمی‌کند. برای دریافت یادآور، از نسخه‌ی جدید Chrome، Edge، Firefox یا سافاری (نصب‌شده روی صفحه‌ی اصلی) استفاده کن.',
  },
};

/**
 * Global dialog that asks for notification access. Opened through
 * `requestNotificationAccess()`; resolves the caller with the user's decision.
 */
export function NotificationAccessDialog() {
  const [request, setRequest] = useState<AccessDialogRequest | null>(null);
  const isDark =
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme')
      ? document.documentElement.getAttribute('data-theme') === 'dark'
      : resolveTheme(readStoredThemeMode()) === 'dark';
  const requestRef = useRef<AccessDialogRequest | null>(null);
  requestRef.current = request;
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<AccessDialogRequest>).detail;
      const prev = requestRef.current;
      requestRef.current = detail;
      prev?.resolve('dismissed');
      setBusy(false);
      setRequest(detail);
    };
    window.addEventListener(ACCESS_DIALOG_EVENT, onOpen);
    return () => window.removeEventListener(ACCESS_DIALOG_EVENT, onOpen);
  }, []);

  const finish = useCallback((outcome: NotificationAccessOutcome) => {
    const active = requestRef.current;
    requestRef.current = null;
    setRequest(null);
    setBusy(false);
    active?.resolve(outcome);
  }, []);

  const handleConfirm = () => {
    // Must be the first call in the click handler so Safari counts it as a user gesture.
    const permissionPromise = Notification.requestPermission();
    setBusy(true);
    void (async () => {
      try {
        const permission = await permissionPromise;
        if (permission !== 'granted') {
          finish('denied');
          return;
        }
        await registerPushForCurrentUser();
        finish('granted');
      } catch {
        finish('denied');
      }
    })();
  };

  const handleClose = () => {
    const mode = request?.mode;
    if (mode === 'install') finish('install-required');
    else if (mode === 'unsupported') finish('unsupported');
    else if (mode === 'blocked') finish('denied');
    else finish('dismissed');
  };

  if (!request) return null;
  const androidInstallCopy: DialogCopy = {
    title: 'نصب وب‌اپلیکیشن',
    body: 'اگر اپلیکیشن را روی گوشی نصب کنی، یادآورهای مرور خیلی راحت‌تر و مطمئن‌تر به دستت می‌رسد:',
    stepsTitle: 'مراحل نصب در کروم اندروید',
    steps: [
      'روی منوی سه‌نقطه (⋮) در بالای مرورگر بزن.',
      'گزینه‌ی «Add to Home screen» یا «Install app» را انتخاب کن.',
      'گزینه‌ی «Install» را تأیید کن تا آیکون اپ به گوشی اضافه شود.',
    ],
  };
  const copy =
    request.mode === 'install' && isAndroidDevice() ? androidInstallCopy : COPY[request.mode];
  const isExplain = request.mode === 'explain';
  const showAndroidInstallTip = isExplain && shouldSuggestAndroidInstall();

  const handleInstallFromExplain = async () => {
    const result = await triggerPwaInstall();
    if (result === 'manual') {
      setRequest((prev) => (prev ? { ...prev, mode: 'install' } : null));
    }
  };

  return (
    // Sheets and modals share z-index 1000; lift above any open sheet (e.g. the reminder sheet).
    <div style={{ position: 'relative', zIndex: 1100 }}>
      <GameModal visible onDismiss={handleClose} ariaLabel={copy.title}>
        <div
          data-testid="notification-access-dialog"
          data-mode={request.mode}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            padding: '22px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <GameText size={19} bold>
              {copy.title}
            </GameText>
            {showAndroidInstallTip ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: isDark ? 'rgba(10, 132, 255, 0.08)' : 'rgba(10, 132, 255, 0.06)',
                border: isDark
                  ? '1px solid rgba(100, 210, 255, 0.28)'
                  : '1px solid rgba(10, 132, 255, 0.24)',
              }}
            >
              <GameText size={12} lineHeight={19} color="var(--game-text-secondary)" style={{ flex: 1 }}>
                اگر اپ را نصب کنی، یادآورها راحت‌تر برایت ارسال می‌شود.
              </GameText>
              <button
                type="button"
                onClick={() => {
                  void handleInstallFromExplain();
                }}
                className="ai-pressable"
                style={{
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 45%, transparent)',
                  background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
                  color: isDark ? '#7CB8FF' : 'var(--game-blue)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                نصب اپ
              </button>
            </div>
          ) : null}

          {isExplain ? (
              <button
                type="button"
                aria-label="بستن"
                onClick={handleClose}
                className="ai-pressable"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '9999px',
                  border: '1px solid var(--game-stroke)',
                  background: 'var(--game-surface-item-bg)',
                  color: 'var(--game-text-secondary)',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <CloseGlyph />
              </button>
            ) : null}
          </div>

          <GameText size={14} lineHeight={23} color="var(--game-text-secondary)">
            {copy.body}
          </GameText>

          {copy.steps ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '16px',
                borderRadius: '18px',
                background: isDark ? 'rgba(245, 158, 11, 0.05)' : 'rgba(245, 158, 11, 0.06)',
                border: isDark
                  ? '1px solid rgba(245, 158, 11, 0.34)'
                  : '1px solid rgba(180, 83, 9, 0.28)',
              }}
            >
              {copy.stepsTitle ? (
                <GameText size={13} bold color={isDark ? '#E89B6C' : '#B45309'}>
                  {copy.stepsTitle}
                </GameText>
              ) : null}
              <ol
                style={{
                  margin: 0,
                  paddingInlineStart: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  color: 'var(--game-text-primary)',
                  fontSize: '13px',
                  lineHeight: '22px',
                }}
              >
                {copy.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ) : null}

          {showAndroidInstallTip ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: isDark ? 'rgba(10, 132, 255, 0.08)' : 'rgba(10, 132, 255, 0.06)',
                border: isDark
                  ? '1px solid rgba(100, 210, 255, 0.28)'
                  : '1px solid rgba(10, 132, 255, 0.24)',
              }}
            >
              <GameText size={12} lineHeight={19} color="var(--game-text-secondary)" style={{ flex: 1 }}>
                اگر اپ را نصب کنی، یادآورها راحت‌تر برایت ارسال می‌شود.
              </GameText>
              <button
                type="button"
                onClick={() => {
                  void handleInstallFromExplain();
                }}
                className="ai-pressable"
                style={{
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid color-mix(in srgb, var(--game-blue) 45%, transparent)',
                  background: 'color-mix(in srgb, var(--game-blue) 14%, transparent)',
                  color: isDark ? '#7CB8FF' : 'var(--game-blue)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                نصب اپ
              </button>
            </div>
          ) : null}

          {isExplain ? (
            <GameButton
              text="فعال‌سازی اعلان"
              variant="primary"
              loading={busy}
              fullWidth
              height={48}
              onClick={handleConfirm}
              style={{ borderRadius: '9999px', marginTop: '4px' }}
            />
          ) : (
            <GameButton
              text="متوجه شدم"
              variant="primary"
              fullWidth
              height={48}
              onClick={handleClose}
              style={{ borderRadius: '9999px', marginTop: '4px' }}
            />
          )}
        </div>
      </GameModal>
    </div>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
