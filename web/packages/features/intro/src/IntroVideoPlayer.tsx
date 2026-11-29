import { useEffect, useRef, useState } from 'react';
import { AppBackButton } from '@aispeaking/ui';
import type { IntroEntrySource } from './introContract.js';

export interface IntroVideoPlayerProps {
  readonly videoUrl: string;
  readonly source: IntroEntrySource;
  readonly onEnded: () => void;
  readonly onError: () => void;
  readonly onSkip: () => void;
  readonly onBack: () => void;
}

export function IntroVideoPlayer({
  videoUrl,
  source,
  onEnded,
  onError,
  onSkip,
  onBack,
}: IntroVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [showUnmuteHint, setShowUnmuteHint] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.muted = false;
    setIsMuted(false);
    setShowUnmuteHint(false);

    const startPlayback = async () => {
      try {
        await video.play();
      } catch {
        if (cancelled) return;
        // Browser blocked unmuted autoplay: fall back to muted playback and prompt user to unmute
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
          if (!cancelled) {
            setShowUnmuteHint(true);
          }
        } catch {
          // If playback still fails, let user use controls or video error handler
        }
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
      try {
        video.pause();
      } catch {
        // ignore cleanup errors
      }
    };
  }, [videoUrl]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      setShowUnmuteHint(false);
    }
  };

  const handleUnmuteFromHint = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setIsMuted(false);
    setShowUnmuteHint(false);
  };

  const handleVideoClick = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted) {
      video.muted = false;
      setIsMuted(false);
      setShowUnmuteHint(false);
    } else if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="پخش ویدیوی معرفی"
      dir="rtl"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.92)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '430px',
          height: '100%',
          maxHeight: '900px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#000',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          overflow: 'hidden',
        }}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          preload="auto"
          onClick={handleVideoClick}
          onEnded={onEnded}
          onError={onError}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            backgroundColor: '#000',
            cursor: 'pointer',
          }}
        />

        {/* Top Controls Bar */}
        <div
          style={{
            position: 'absolute',
            top: 'max(16px, env(safe-area-inset-top))',
            left: '16px',
            right: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 10,
          }}
        >
          {source === 'profile' ? (
            <AppBackButton
              onClick={onBack}
              style={{
                background: 'rgba(255, 255, 255, 0.20)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                color: '#FFFFFF',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
              }}
            />
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSkip();
              }}
              className="ai-pressable ai-pressable-hover"
              style={{
                padding: '8px 18px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                borderRadius: '20px',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                fontFamily: 'var(--font-persian)',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
              }}
            >
              رد کردن ›
            </button>
          )}

          <button
            type="button"
            aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
            onClick={handleToggleMute}
            className="ai-pressable ai-pressable-hover"
            style={{
              width: '38px',
              height: '38px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              borderRadius: '50%',
              color: '#ffffff',
              fontSize: '16px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>

        {/* Autoplay Muted Unmute Hint */}
        {showUnmuteHint ? (
          <button
            type="button"
            onClick={handleUnmuteFromHint}
            className="ai-pressable ai-pressable-hover"
            style={{
              position: 'absolute',
              bottom: 'max(24px, env(safe-area-inset-bottom))',
              backgroundColor: 'rgba(30, 41, 59, 0.85)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              border: '1px solid rgba(59, 130, 246, 0.5)',
              color: '#60A5FA',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 700,
              fontFamily: 'var(--font-persian)',
              cursor: 'pointer',
              zIndex: 10,
            }}
          >
            🔊 برای شنیدن صدا لمس کنید
          </button>
        ) : null}
      </div>
    </div>
  );
}
