import { useState } from 'react';
import {
  AnnouncementDialog,
  AppLoadingIndicator,
  appLogoSrc,
  GameButton,
  GameText,
  GlassPanel,
  SupportDialog,
  SupportIcon,
} from '@aispeaking/ui';
import type { SplashIntent, SplashUiState } from './splashContract.js';

export interface SplashScreenProps {
  readonly uiState: SplashUiState;
  readonly onIntent: (intent: SplashIntent) => void;
  readonly showText?: boolean;
  readonly onSupportClick?: () => void;
}

export function SplashScreen({
  uiState,
  onIntent,
  showText = true,
  onSupportClick,
}: SplashScreenProps) {
  const [showSupportDialog, setShowSupportDialog] = useState(false);

  const showMinimalSpinner = !showText && uiState.errorMessage === null;

  return (
    <main
      dir="rtl"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        minHeight: '100dvh',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        background: 'var(--splash-bg)',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {showMinimalSpinner ? (
        <AppLoadingIndicator size={36} color="var(--game-blue)" />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            maxWidth: '440px',
            padding: '0 28px',
            boxSizing: 'border-box',
          }}
        >
          {showText ? (
            <>
              <div
                className="ai-splash-float"
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '190px',
                  height: '190px',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    background: 'var(--splash-glow)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '116px',
                    height: '116px',
                    borderRadius: '34px',
                    backgroundColor: '#FFFFFF',
                    border: '2px solid var(--game-stroke-strong)',
                    padding: '16px',
                    boxSizing: 'border-box',
                    boxShadow: '0 16px 40px rgba(0, 0, 0, 0.16)',
                  }}
                >
                  <img
                    src={appLogoSrc}
                    alt="AI Speaking Plus"
                    width={80}
                    height={80}
                    style={{
                      width: '80px',
                      height: '80px',
                      objectFit: 'contain',
                      display: 'block',
                    }}
                  />
                </div>
              </div>

              <div style={{ height: '28px' }} />

              <GameText size={30} bold latin align="center">
                AI Speaking Plus
              </GameText>

              <div style={{ height: '8px' }} />

              <GameText
                size={16}
                bold
                color="var(--game-blue)"
                align="center"
              >
                مکالمه انگلیسی، مثل یک ماجراجویی
              </GameText>

              <div style={{ height: '52px' }} />
            </>
          ) : null}

          {uiState.isLoading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <AppLoadingIndicator size={34} color="var(--game-blue)" />
              {showText ? (
                <GameText
                  size={13}
                  color="var(--game-text-secondary)"
                  align="center"
                >
                  در حال آماده‌سازی…
                </GameText>
              ) : null}
            </div>
          ) : null}

          {uiState.errorMessage !== null ? (
            <GlassPanel
              variant="solid"
              borderRadius={24}
              borderColor="rgba(255, 69, 58, 0.50)"
              style={{ width: '100%' }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '20px',
                  gap: '10px',
                }}
              >
                <GameText
                  size={16}
                  bold
                  color="var(--game-coral)"
                  align="center"
                >
                  اتصال برقرار نشد
                </GameText>
                <GameText
                  size={13}
                  lineHeight={21}
                  color="var(--game-text-secondary)"
                  align="center"
                >
                  {uiState.errorMessage}
                </GameText>
                <div style={{ height: '4px' }} />
                <GameButton
                  text="تلاش دوباره"
                  variant="primary"
                  fullWidth
                  onClick={() => onIntent({ type: 'RETRY' })}
                />
                <GameButton
                  text="ارتباط با پشتیبانی"
                  variant="glass"
                  icon={<SupportIcon style={{ width: '19px', height: '19px' }} />}
                  fullWidth
                  onClick={() => {
                    if (onSupportClick) {
                      onSupportClick();
                    } else {
                      setShowSupportDialog(true);
                    }
                  }}
                />
              </div>
            </GlassPanel>
          ) : null}
        </div>
      )}

      <SupportDialog
        visible={showSupportDialog}
        onDismiss={() => setShowSupportDialog(false)}
      />

      <AnnouncementDialog
        visible={uiState.showAnnouncementDialog}
        announcement={uiState.activeAnnouncement}
        onDismiss={() => onIntent({ type: 'DISMISS_ANNOUNCEMENT' })}
        onPrimaryClick={() => onIntent({ type: 'ANNOUNCEMENT_PRIMARY_ACTION' })}
        onSecondaryClick={() => onIntent({ type: 'ANNOUNCEMENT_SECONDARY_ACTION' })}
        onSuppressionToggle={(suppressed) => {
          if (suppressed && uiState.activeAnnouncement) {
            onIntent({
              type: 'SUPPRESS_ANNOUNCEMENT',
              announcementId: uiState.activeAnnouncement.id,
            });
          }
        }}
      />
    </main>
  );
}
