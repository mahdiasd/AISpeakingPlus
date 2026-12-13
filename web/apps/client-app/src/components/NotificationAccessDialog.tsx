import { useCallback, useEffect, useRef, useState } from 'react';
import { BellIcon, GameButton, GameModal, GameText } from '@aispeaking/ui';
import {
  ACCESS_DIALOG_EVENT,
  type AccessDialogMode,
  type AccessDialogRequest,
  type NotificationAccessOutcome,
} from '../notifications/notificationAccess.js';
import { registerPushForCurrentUser } from '../notifications/pushRegistration.js';

interface DialogCopy {
  readonly title: string;
  readonly body: string;
  readonly steps?: readonly string[];
}

const COPY: Readonly<Record<AccessDialogMode, DialogCopy>> = {
  explain: {
    title: 'اجازه‌ی نوتیفیکیشن',
    body: 'برای اینکه سر ساعت یادآور، فلش‌کارت‌هایت را به تو یادآوری کنیم، به دسترسی اعلان‌ها نیاز داریم. بعد از تأیید، مرورگر از تو اجازه می‌گیرد.',
  },
  blocked: {
    title: 'اعلان‌ها مسدود شده‌اند',
    body: 'دسترسی اعلان برای این سایت بسته است و ما نمی‌توانیم دوباره آن را درخواست کنیم. از تنظیمات مرورگر، اعلان‌ها را برای AI Speaking Plus فعال کن:',
    steps: [
      'روی قفل یا آیکون تنظیمات کنار آدرس سایت بزن.',
      'گزینه‌ی «Notifications» (اعلان‌ها) را روی «Allow» بگذار.',
      'صفحه را دوباره باز کن و یادآور را ذخیره کن.',
    ],
  },
  install: {
    title: 'ابتدا اپ را نصب کن',
    body: 'سافاری در آیفون و آیپد فقط به اپ‌های نصب‌شده اجازه‌ی ارسال اعلان می‌دهد. با این مراحل نصبش کن:',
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
  const requestRef = useRef<AccessDialogRequest | null>(null);
  requestRef.current = request;
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<AccessDialogRequest>).detail;
      requestRef.current?.resolve('dismissed');
      setBusy(false);
      setRequest(detail);
    };
    window.addEventListener(ACCESS_DIALOG_EVENT, onOpen);
    return () => window.removeEventListener(ACCESS_DIALOG_EVENT, onOpen);
  }, []);

  const finish = useCallback((outcome: NotificationAccessOutcome) => {
    requestRef.current?.resolve(outcome);
    setRequest(null);
    setBusy(false);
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
  const copy = COPY[request.mode];
  const isExplain = request.mode === 'explain';

  return (
    // Sheets and modals share z-index 1000; lift above any open sheet (e.g. the reminder sheet).
    <div style={{ position: 'relative', zIndex: 1100 }}>
    <GameModal visible onDismiss={handleClose} ariaLabel={copy.title}>
      <div
        data-testid="notification-access-dialog"
        data-mode={request.mode}
        style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'stretch', paddingTop: 6 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <BellIcon width={22} height={22} style={{ color: 'var(--game-sky)', flexShrink: 0 }} />
          <GameText size={17} bold align="center">
            {copy.title}
          </GameText>
        </div>
        <GameText size={13} lineHeight={22} color="var(--game-text-secondary)" align="center">
          {copy.body}
        </GameText>
        {copy.steps ? (
          <ol
            style={{
              margin: 0,
              paddingInlineStart: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              color: 'var(--game-text-primary)',
              fontSize: 13,
              lineHeight: '22px',
            }}
          >
            {copy.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : null}
        {isExplain ? (
          <>
            <GameButton text="اجازه می‌دهم" loading={busy} fullWidth onClick={handleConfirm} />
            <GameButton text="فعلاً نه" variant="glass" fullWidth onClick={handleClose} />
          </>
        ) : (
          <GameButton text="متوجه شدم" fullWidth onClick={handleClose} />
        )}
      </div>
    </GameModal>
    </div>
  );
}
