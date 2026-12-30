import { useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { GameButton, GameModal, GameText } from '@aispeaking/ui';
import { isCapacitorDistribution } from '../config/distribution.js';
import {
  OTA_UPDATE_READY_EVENT,
  applyOtaUpdate,
  checkAndStageOtaUpdate,
  type OtaUpdateEventDetail,
} from '../native/otaUpdater.js';

const INITIAL_CHECK_DELAY_MS = 2_500;

export interface MandatoryOtaDialogProps {
  readonly update: OtaUpdateEventDetail | null;
  readonly applying: boolean;
  readonly errorMessage?: string | null;
  readonly onApply: () => void;
  readonly onDismiss?: () => void;
}

/**
 * Frosted-glass modal matching the app's existing dialog language
 * (GameModal, AddCardSheet, NotificationAccessDialog).
 * - For `mandatory: true`, it is non-dismissible with a single restart button.
 * - For `mandatory: false`, it offers immediate apply ("اعمال همین حالا") or "بعداً".
 */
export function MandatoryOtaDialog({
  update,
  applying,
  errorMessage,
  onApply,
  onDismiss,
}: MandatoryOtaDialogProps) {
  if (!update) return null;

  const isMandatory = update.mandatory;
  const canDismiss = !isMandatory && !applying && Boolean(onDismiss);

  return (
    <div style={{ position: 'relative', zIndex: 1100 }}>
      <GameModal
        visible
        onDismiss={() => {
          if (canDismiss) onDismiss?.();
        }}
        dismissOnScrimClick={canDismiss}
        ariaLabel={isMandatory ? 'بروزرسانی ضروری اپلیکیشن' : 'بروزرسانی جدید اپلیکیشن'}
      >
        <div
          dir="rtl"
          data-testid={isMandatory ? 'mandatory-ota-dialog' : 'optional-ota-dialog'}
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
            <GameText size={17} bold color="var(--game-text-primary)">
              {isMandatory ? 'بروزرسانی ضروری آماده است' : 'بروزرسانی جدید آماده است'}
            </GameText>
            <span
              dir="ltr"
              style={{
                unicodeBidi: 'isolate',
                background: 'var(--game-surface-item-bg)',
                border: '1px solid var(--game-stroke)',
                borderRadius: '9999px',
                padding: '4px 10px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--game-text-secondary)',
                flexShrink: 0,
              }}
            >
              {`v${update.version}`}
            </span>
          </div>

          <GameText size={13} lineHeight={22} color="var(--game-text-secondary)">
            {isMandatory
              ? 'یک اصلاح ضروری با موفقیت دانلود و تأیید شده است. برای ادامه استفاده از اپلیکیشن، نسخه جدید را اعمال و برنامه را مجدداً راه‌اندازی کنید.'
              : 'نسخه جدید با موفقیت دانلود و تأیید شد. می‌توانید همین حالا آن را اعمال کنید یا بگذارید در اجرای بعدی برنامه به‌صورت خودکار فعال شود.'}
          </GameText>

          {update.releaseNotes ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                padding: '14px 16px',
                borderRadius: '18px',
                background: 'var(--game-surface-item-bg)',
                border: '1px solid var(--game-stroke)',
              }}
            >
              <GameText size={12} bold color="var(--game-text-primary)">
                توضیحات نسخه
              </GameText>
              <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
                {update.releaseNotes}
              </GameText>
            </div>
          ) : null}

          {errorMessage ? (
            <GameText size={12} lineHeight={19} color="var(--game-danger, #EF4444)">
              {errorMessage}
            </GameText>
          ) : null}

          {isMandatory ? (
            <GameButton
              text="اعمال بروزرسانی و راه‌اندازی مجدد"
              variant="primary"
              fullWidth
              height={48}
              loading={applying}
              onClick={onApply}
              style={{ borderRadius: '9999px', marginTop: '4px' }}
            />
          ) : (
            <div style={{ display: 'flex', gap: '10px', width: '100%', marginTop: '4px' }}>
              <div style={{ flex: 1 }}>
                <GameButton
                  text="بعداً"
                  variant="glass"
                  fullWidth
                  height={48}
                  disabled={applying}
                  onClick={() => onDismiss?.()}
                  style={{ borderRadius: '9999px' }}
                />
              </div>
              <div style={{ flex: 1.5 }}>
                <GameButton
                  text="اعمال همین حالا"
                  variant="primary"
                  fullWidth
                  height={48}
                  loading={applying}
                  onClick={onApply}
                  style={{ borderRadius: '9999px' }}
                />
              </div>
            </div>
          )}
        </div>
      </GameModal>
    </div>
  );
}

/**
 * Coordinates deferred background OTA checks (never blocking startup/splash).
 * Non-mandatory updates are staged silently by `otaUpdater.ts` for the next cold launch
 * without showing any dialog; MandatoryOtaDialog is only shown when `mandatory: true`.
 * Completely inert on the web/PWA distribution channel.
 */
export function OtaUpdateManager() {
  const isNative = isCapacitorDistribution();
  const [pendingUpdate, setPendingUpdate] = useState<OtaUpdateEventDetail | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const dismissedVersionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isNative) return;

    const onUpdateReady = (event: Event) => {
      const customEvent = event as CustomEvent<OtaUpdateEventDetail>;
      const detail = customEvent.detail;
      if (!detail || !detail.mandatory) return;
      if (dismissedVersionsRef.current.has(detail.version)) {
        return;
      }
      setApplyError(null);
      setPendingUpdate(detail);
    };

    window.addEventListener(OTA_UPDATE_READY_EVENT, onUpdateReady);

    const startupTimer = window.setTimeout(() => {
      void checkAndStageOtaUpdate({ force: true });
    }, INITIAL_CHECK_DELAY_MS);

    let removed = false;
    let removeListener: (() => Promise<void>) | undefined;
    void App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void checkAndStageOtaUpdate();
      }
    }).then((handle) => {
      if (removed) {
        void handle.remove();
      } else {
        removeListener = () => handle.remove();
      }
    });

    return () => {
      removed = true;
      window.removeEventListener(OTA_UPDATE_READY_EVENT, onUpdateReady);
      window.clearTimeout(startupTimer);
      if (removeListener) {
        void removeListener();
      }
    };
  }, [isNative]);

  if (!isNative || !pendingUpdate) return null;

  const handleApply = () => {
    setApplying(true);
    setApplyError(null);
    void applyOtaUpdate(pendingUpdate.bundleId).catch(() => {
      setApplying(false);
      setApplyError('اعمال بروزرسانی انجام نشد. لطفاً دوباره تلاش کنید.');
    });
  };

  const handleDismiss = () => {
    if (pendingUpdate.mandatory) return;
    dismissedVersionsRef.current.add(pendingUpdate.version);
    setPendingUpdate(null);
  };

  return (
    <MandatoryOtaDialog
      update={pendingUpdate}
      applying={applying}
      errorMessage={applyError}
      onApply={handleApply}
      onDismiss={pendingUpdate.mandatory ? undefined : handleDismiss}
    />
  );
}
