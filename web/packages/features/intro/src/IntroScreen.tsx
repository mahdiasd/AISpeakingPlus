import { AppBackButton, GameButton, GameText, PlayIcon } from '@aispeaking/ui';
import { IntroVideoPlayer } from './IntroVideoPlayer.js';
import type { IntroIntent, IntroUiState } from './introContract.js';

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
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: uiState.isPlayingVideo
          ? 'linear-gradient(180deg, #090A10 0%, #141726 50%, #090A10 100%)'
          : 'var(--intro-bg)',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        boxSizing: 'border-box',
        overflowX: 'hidden',
      }}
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
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
          }}
        >
          {/* Symmetrical Top Bar (RTL: Start = Right, End = Left) */}
          <header
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              minHeight: '58px',
              padding: '10px 16px',
              boxSizing: 'border-box',
            }}
          >
            {/* Start Anchor (Top-Right in RTL): Back button only when opened from Profile */}
            <div
              style={{
                position: 'absolute',
                insetInlineStart: '16px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {isProfile ? (
                <AppBackButton onClick={() => onIntent({ type: 'BACK' })} />
              ) : null}
            </div>

            <GameText size={17} bold align="center">
              داستان بازی
            </GameText>

            {/* End Anchor (Top-Left in RTL): Skip button only when opened from Splash */}
            <div
              style={{
                position: 'absolute',
                insetInlineEnd: '16px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {isSplash ? (
                <GameButton
                  text="رد کردن"
                  onClick={() => onIntent({ type: 'SKIP' })}
                  variant="glass"
                  height={36}
                  textSize={12}
                />
              ) : null}
            </div>
          </header>

          {/* Centered Briefing Content */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px 24px 28px',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '380px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '20px',
              }}
            >
              {/* Glowing Hero Play Preview Badge */}
              <button
                type="button"
                aria-label="پخش ویدیو"
                onClick={() => onIntent({ type: 'START_PLAYBACK' })}
                className="ai-pressable ai-pressable-hover"
                style={{
                  width: '108px',
                  height: '108px',
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle, rgba(10, 132, 255, 0.20) 0%, rgba(10, 132, 255, 0.07) 60%, rgba(10, 132, 255, 0.02) 100%)',
                  border: '1.5px solid rgba(10, 132, 255, 0.40)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                  outline: 'none',
                  marginTop: '10px',
                }}
              >
                <span
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: '#007AFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 20px rgba(0, 122, 255, 0.35)',
                  }}
                >
                  <PlayIcon style={{ width: '26px', height: '26px', color: '#FFFFFF' }} />
                </span>
              </button>

              {/* Title & Short Story Motivation */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                }}
              >
                <GameText size={20} bold align="center">
                  داستان بازی چطور شروع می‌شود؟
                </GameText>

                <GameText
                  size={14}
                  lineHeight={23}
                  color="var(--game-text-secondary)"
                  align="justify"
                  style={{ width: '100%' }}
                >
                  تمام تمرین‌ها و مراحل این برنامه، مأموریت‌های یک سفر واقعی از تهران تا لندن هستند.
                  این ویدیوی کوتاه را ببینید تا با هدف بازی و نقش خودتان در این مسیر آشنا شوید.
                </GameText>
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginTop: '8px',
                }}
              >
                <GameButton
                  text="تماشای داستان بازی"
                  icon={<PlayIcon style={{ width: '18px', height: '18px' }} />}
                  onClick={() => onIntent({ type: 'START_PLAYBACK' })}
                  variant="primary"
                  height={50}
                  textSize={15}
                  fullWidth
                />

                {isSplash ? (
                  <GameButton
                    text="ورود مستقیم به مراحل"
                    onClick={() => onIntent({ type: 'SKIP' })}
                    variant="glass"
                    height={46}
                    textSize={14}
                    fullWidth
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
