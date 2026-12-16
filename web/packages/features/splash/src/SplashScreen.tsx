import { useState } from 'react';
import {
  AnnouncementDialog,
  appLogoSrc,
  GameButton,
  GameText,
  GlassPanel,
  LoaderGooeyBlobs,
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

interface SplashParticle {
  readonly top: string;
  readonly left: string;
  readonly size: number;
  readonly delay: string;
  readonly duration: string;
}

const SPLASH_PARTICLES: readonly SplashParticle[] = [
  { top: '9%', left: '16%', size: 2, delay: '0s', duration: '3.2s' },
  { top: '12%', left: '52%', size: 1.5, delay: '0.8s', duration: '3.8s' },
  { top: '15%', left: '84%', size: 2, delay: '1.4s', duration: '2.9s' },
  { top: '22%', left: '28%', size: 1.5, delay: '0.4s', duration: '4.1s' },
  { top: '26%', left: '72%', size: 2, delay: '1.9s', duration: '3.4s' },
  { top: '34%', left: '12%', size: 2, delay: '1.1s', duration: '3.6s' },
  { top: '39%', left: '88%', size: 1.5, delay: '0.3s', duration: '3.1s' },
  { top: '48%', left: '8%', size: 1.5, delay: '2.1s', duration: '4.0s' },
  { top: '53%', left: '91%', size: 2, delay: '0.6s', duration: '3.5s' },
  { top: '64%', left: '19%', size: 2, delay: '1.5s', duration: '3.3s' },
  { top: '68%', left: '81%', size: 1.5, delay: '0.9s', duration: '3.9s' },
  { top: '76%', left: '57%', size: 2, delay: '1.7s', duration: '3.0s' },
  { top: '82%', left: '26%', size: 1.5, delay: '0.2s', duration: '4.2s' },
  { top: '86%', left: '74%', size: 2, delay: '1.2s', duration: '3.4s' },
];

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
      {/* Subtle ambient starfield particles */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {SPLASH_PARTICLES.map((particle, index) => (
          <span
            key={index}
            className="ai-splash-star"
            style={{
              position: 'absolute',
              top: particle.top,
              left: particle.left,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              borderRadius: '50%',
              backgroundColor: 'var(--splash-particle-color)',
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          />
        ))}
      </div>

      {showMinimalSpinner ? (
        <LoaderGooeyBlobs size={20} color="var(--game-blue)" />
      ) : (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            maxWidth: '420px',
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
                  width: '180px',
                  height: '180px',
                }}
              >
                <div
                  aria-hidden="true"
                  className="ai-splash-glow"
                  style={{
                    position: 'absolute',
                    inset: '10px',
                    borderRadius: '50%',
                    background: 'var(--splash-glow)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  className="ai-splash-card-enter"
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '108px',
                    height: '108px',
                    borderRadius: '28px',
                    background: 'var(--splash-card-bg)',
                    border: '1px solid var(--splash-card-border)',
                    boxShadow: 'var(--splash-card-shadow)',
                    overflow: 'hidden',
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="ai-splash-sheen"
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: '48%',
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.16) 50%, transparent 100%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <img
                    src={appLogoSrc}
                    alt="AI Speaking Plus"
                    width={66}
                    height={66}
                    style={{
                      position: 'relative',
                      width: '66px',
                      height: '66px',
                      objectFit: 'contain',
                      display: 'block',
                      filter: 'drop-shadow(0 4px 12px rgba(56, 189, 248, 0.22))',
                    }}
                  />
                </div>
              </div>

              <div style={{ height: '12px' }} />

              <div
                className="ai-splash-text-enter"
                style={{ animationDelay: '120ms' }}
              >
                <GameText
                  size={28}
                  bold
                  latin
                  align="center"
                  color="var(--game-text-primary)"
                >
                  AI Speaking Plus
                </GameText>
              </div>

              <div style={{ height: '8px' }} />

              <div
                className="ai-splash-text-enter"
                style={{ animationDelay: '220ms' }}
              >
                <GameText
                  size={15}
                  color="var(--game-text-secondary)"
                  align="center"
                >
                  مکالمه انگلیسی، مثل یک ماجراجویی
                </GameText>
              </div>
            </>
          ) : null}

          {uiState.isLoading && !showText ? (
            <div style={{ marginTop: '24px' }}>
              <LoaderGooeyBlobs size={18} color="var(--game-blue)" />
            </div>
          ) : null}

          {uiState.errorMessage !== null ? (
            <GlassPanel
              variant="solid"
              borderRadius={24}
              borderColor="rgba(255, 69, 58, 0.50)"
              style={{ width: '100%', marginTop: showText ? '32px' : '0px' }}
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

      {uiState.isLoading && showText ? (
        <div
          className="ai-splash-text-enter"
          style={{
            position: 'absolute',
            bottom: 'calc(36px + env(safe-area-inset-bottom, 0px))',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
            animationDelay: '320ms',
          }}
        >
          <span className="ai-splash-status-pulse">
            <GameText
              size={13}
              color="var(--game-text-muted)"
              align="center"
            >
              در حال آماده‌سازی…
            </GameText>
          </span>
        </div>
      ) : null}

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

      {uiState.showUpdateDialog !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="splash-update-dialog"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: 'rgba(6, 10, 24, 0.72)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <GlassPanel
            borderRadius={28}
            style={{ width: '100%', maxWidth: '360px', padding: '24px' }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <GameText size={18} bold align="center">
                {uiState.showUpdateDialog === 'force'
                  ? 'به‌روزرسانی اجباری'
                  : 'نسخه جدید منتشر شد'}
              </GameText>
              <GameText
                size={14}
                color="var(--game-text-secondary)"
                align="center"
              >
                {uiState.updateConfig?.message?.trim() ||
                  (uiState.showUpdateDialog === 'force'
                    ? 'برای ادامه استفاده از اپلیکیشن، لطفاً آخرین نسخه را از مارکت دریافت و نصب کنید.'
                    : 'نسخه جدید اپلیکیشن با امکانات و بهبودهای تازه در دسترس است.')}
              </GameText>
              <div style={{ height: '4px' }} />
              <GameButton
                text="به‌روزرسانی"
                variant="primary"
                fullWidth
                onClick={() => onIntent({ type: 'ACCEPT_UPDATE' })}
              />
              {uiState.showUpdateDialog === 'suggest' ? (
                <GameButton
                  text="بعداً"
                  variant="glass"
                  fullWidth
                  onClick={() => onIntent({ type: 'DISMISS_UPDATE' })}
                />
              ) : null}
            </div>
          </GlassPanel>
        </div>
      ) : null}
    </main>
  );
}
