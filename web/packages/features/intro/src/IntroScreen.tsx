import { AppBackButton, GameButton, GameText, NoiseBg } from '@aispeaking/ui';
import { IntroVideoPlayer } from './IntroVideoPlayer.js';
import { SpecularButton } from './SpecularButton.js';
import type { IntroIntent, IntroUiState } from './introContract.js';
import './IntroScreen.css';

export interface IntroScreenProps {
  readonly uiState: IntroUiState;
  readonly onIntent: (intent: IntroIntent) => void;
}

export function IntroScreen({ uiState, onIntent }: IntroScreenProps) {
  const isSplash = uiState.source === 'splash';
  const isProfile = uiState.source === 'profile';

  return (
    <main
      dir="rtl"
      className={uiState.isPlayingVideo ? 'intro-root intro-root--playing' : 'intro-root'}
    >
      {uiState.isPlayingVideo ? (
        <>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <GameText size={15} color="#B8C0D4" align="center">
                در حال پخش داستان بازی...
              </GameText>
              {isSplash ? (
                <GameButton
                  text="رد کردن و ورود به مراحل ›"
                  onClick={() => onIntent({ type: 'SKIP' })}
                  variant="primary"
                  height={38}
                  textSize={13}
                />
              ) : null}
            </div>
          </div>

          <IntroVideoPlayer
            videoUrl={uiState.videoUrl}
            source={uiState.source}
            onEnded={() => onIntent({ type: 'VIDEO_ENDED' })}
            onError={() => onIntent({ type: 'VIDEO_ERROR' })}
            onSkip={() => onIntent({ type: 'SKIP' })}
            onBack={() => onIntent({ type: 'BACK' })}
          />
        </>
      ) : (
        <>
          <NoiseBg />

          <header className="intro-topbar">
            <div className="intro-topbar-inner">
              <div className="intro-topbar-start">
                {isProfile ? (
                  <AppBackButton onClick={() => onIntent({ type: 'BACK' })} />
                ) : (
                  <div style={{ width: '44px', height: '44px' }} aria-hidden="true" />
                )}
              </div>

              <h1 className="intro-topbar-title">داستان بازی</h1>

              <div className="intro-topbar-end">
                {isSplash ? (
                  <GameButton
                    text="رد کردن"
                    onClick={() => onIntent({ type: 'SKIP' })}
                    variant="glass"
                    height={36}
                    textSize={12}
                  />
                ) : (
                  <div style={{ width: '44px', height: '44px' }} aria-hidden="true" />
                )}
              </div>
            </div>
          </header>

          <div className="intro-body">
            <div className="intro-content">
              <div className="intro-copy">
                <h2 className="intro-heading">داستان بازی چطور شروع می‌شود؟</h2>
                <p className="intro-description">
                  تمام تمرین‌ها و مراحل این برنامه، مأموریت‌های یک سفر واقعی از تهران تا لندن
                  هستند. این ویدیوی کوتاه را ببینید تا با هدف بازی و نقش خودتان در این مسیر آشنا
                  شوید.
                </p>
              </div>

              <div className="intro-actions">
                <SpecularButton
                  size="lg"
                  radius={18}
                  tint="#ffffff"
                  tintOpacity={0.04}
                  textColor="#f5f5f5"
                  lineColor="#ffffff"
                  baseColor="#525252"
                  intensity={1}
                  idleIntensity={0.35}
                  shineSize={10}
                  shineFade={34}
                  thickness={1.2}
                  glow={1}
                  followMouse
                  proximity={250}
                  fullWidth
                  onClick={() => onIntent({ type: 'START_PLAYBACK' })}
                >
                  تماشای داستان بازی
                </SpecularButton>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
