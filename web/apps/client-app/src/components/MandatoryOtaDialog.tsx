import { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { GameButton, GameModal, GameText } from '@aispeaking/ui';
import { isCapacitorDistribution } from '../config/distribution.js';
import {
  MANDATORY_OTA_EVENT,
  applyMandatoryOtaUpdate,
  checkAndStageOtaUpdate,
  type MandatoryOtaEventDetail,
} from '../native/otaUpdater.js';

const INITIAL_CHECK_DELAY_MS = 2_500;

export interface MandatoryOtaDialogProps {
  readonly update: MandatoryOtaEventDetail | null;
  readonly applying: boolean;
  readonly errorMessage?: string | null;
  readonly onApply: () => void;
}

/**
 * Non-dismissible frosted-glass modal matching the app's existing dialog language
 * (GameModal, AddCardSheet, NotificationAccessDialog). Shown strictly for
 * `mandatory: true` OTA hotfixes after download and SHA-256 verification succeed.
 */
export function MandatoryOtaDialog({
  update,
  applying,
  errorMessage,
  onApply,
}: MandatoryOtaDialogProps) {
  if (!update) return null;

  return (
    <div style={{ position: 'relative', zIndex: 1100 }}>
      <GameModal
        visible
        onDismiss={() => {
          // Intentionally non-dismissible for mandatory hotfixes.
        }}
        dismissOnScrimClick={false}
        ariaLabel="بروزرسانی ضروری اپلیکیشن"
      >
        <div
          dir="rtl"
          data-testid="mandatory-ota-dialog"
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
              بروزرسانی ضروری آماده است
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
            یک اصلاح ضروری با موفقیت دانلود و تأیید شده است. برای ادامه استفاده از اپلیکیشن،
            نسخه جدید را اعمال و برنامه را مجدداً راه‌اندازی کنید.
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

          <GameButton
            text="اعمال بروزرسانی و راه‌اندازی مجدد"
            variant="primary"
            fullWidth
            height={48}
            loading={applying}
            onClick={onApply}
            style={{ borderRadius: '9999px', marginTop: '4px' }}
          />
        </div>
      </GameModal>
    </div>
  );
}

/**
 * Coordinates deferred background OTA checks (never blocking startup/splash)
 * and displays MandatoryOtaDialog only when a critical hotfix is ready.
 * Completely inert on the web/PWA distribution channel.
 */
export function OtaUpdateManager() {
  const isNative = isCapacitorDistribution();
  const [mandatoryUpdate, setMandatoryUpdate] = useState<MandatoryOtaEventDetail | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!isNative) return;

    const onMandatoryReady = (event: Event) => {
      const customEvent = event as CustomEvent<MandatoryOtaEventDetail>;
      if (customEvent.detail) {
        setApplyError(null);
        setMandatoryUpdate(customEvent.detail);
      }
    };

    window.addEventListener(MANDATORY_OTA_EVENT, onMandatoryReady);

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
      window.removeEventListener(MANDATORY_OTA_EVENT, onMandatoryReady);
      window.clearTimeout(startupTimer);
      if (removeListener) {
        void removeListener();
      }
    };
  }, [isNative]);

  if (!isNative || !mandatoryUpdate) return null;

  const handleApply = () => {
    setApplying(true);
    setApplyError(null);
    void applyMandatoryOtaUpdate(mandatoryUpdate.bundleId).catch(() => {
      setApplying(false);
      setApplyError('اعمال بروزرسانی انجام نشد. لطفاً دوباره تلاش کنید.');
    });
  };

  return (
    <MandatoryOtaDialog
      update={mandatoryUpdate}
      applying={applying}
      errorMessage={applyError}
      onApply={handleApply}
    />
  );
}
