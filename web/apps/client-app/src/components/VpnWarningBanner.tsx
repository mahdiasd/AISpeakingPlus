import { useEffect, useState } from 'react';
import { appContainer } from '../di/container.js';

/**
 * Full-width, compact top warning banner shown when the backend detects a non-Iranian IP
 * (via ArvanCloud's `ar-real-country` header), advising the user to disable VPN for better performance.
 * Dismissal state is kept in memory only so it reappears on page refresh.
 */
export function VpnWarningBanner() {
  const [isNonIranIp, setIsNonIranIp] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    let active = true;

    appContainer.getAppConfigUseCase
      .execute()
      .then((result) => {
        if (!active || !result.ok) return;
        if (result.data.isNonIranIp) {
          setIsNonIranIp(true);
        }
      })
      .catch(() => {
        // Ignore config fetch errors for this non-blocking advisory banner
      });

    return () => {
      active = false;
    };
  }, []);

  if (!isNonIranIp || isDismissed) {
    return null;
  }

  return (
    <div
      dir="rtl"
      role="status"
      data-testid="vpn-warning-banner"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9998,
        width: '100%',
        minHeight: '32px',
        padding: 'calc(4px + env(safe-area-inset-top, 0px)) 12px 4px',
        background: 'rgba(245, 158, 11, 0.94)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(180, 83, 9, 0.35)',
        color: '#1c1917',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        fontSize: '12px',
        fontWeight: 600,
        lineHeight: 1.35,
        boxSizing: 'border-box',
      }}
    >
      <span
        style={{
          flex: 1,
          textAlign: 'center',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        به نظر می‌رسد فیلترشکن شما روشن است؛ برای سرعت و کیفیت بهتر، لطفاً آن را خاموش کنید.
      </span>
      <button
        type="button"
        aria-label="بستن هشدار فیلترشکن"
        data-testid="vpn-warning-close"
        onClick={() => setIsDismissed(true)}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#1c1917',
          fontSize: '16px',
          fontWeight: 700,
          lineHeight: 1,
          cursor: 'pointer',
          padding: '2px 6px',
          flexShrink: 0,
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        ×
      </button>
    </div>
  );
}
