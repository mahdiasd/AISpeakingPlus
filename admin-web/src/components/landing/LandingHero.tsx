import React, { useState, useEffect } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import { SparkleShimmerButton } from './SparkleShimmerButton';

interface LandingHeroProps {
  onLaunchApp: () => void;
}

const MOBILE_BREAKPOINT = '(max-width: 767px)';

const WAVE_BARS = [
  { height: 10, delay: '0ms' },
  { height: 18, delay: '140ms' },
  { height: 24, delay: '280ms' },
  { height: 16, delay: '420ms' },
  { height: 11, delay: '560ms' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({ onLaunchApp }) => {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const saveData = Boolean(nav.connection?.saveData);
    const slowNet =
      nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

    if (prefersReduced || saveData || slowNet) {
      return;
    }

    const pickVideo = () => {
      const isMobile = window.matchMedia(MOBILE_BREAKPOINT).matches;
      setVideoSrc(isMobile ? '/videos/hero-mobile.mp4' : '/videos/hero-desktop.mp4');
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let timerId: number | undefined;
    let idleId: number | undefined;

    const scheduleLoad = () => {
      if (win.requestIdleCallback) {
        idleId = win.requestIdleCallback(pickVideo, { timeout: 1800 });
      } else {
        timerId = window.setTimeout(pickVideo, 600);
      }
    };

    if (document.readyState === 'complete') {
      scheduleLoad();
    } else {
      window.addEventListener('load', scheduleLoad, { once: true });
    }

    return () => {
      window.removeEventListener('load', scheduleLoad);
      if (idleId !== undefined && win.cancelIdleCallback) {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  return (
    <section className="relative w-full min-h-[100svh] sm:min-h-[700px] lg:min-h-[92svh] flex items-end overflow-hidden bg-[#070A12] pt-24 pb-10 sm:pb-16 lg:pb-20">
      {/* Immediate LCP Poster Picture (zero layout shift, ~18KB WebP) */}
      <picture className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <source
          media={MOBILE_BREAKPOINT}
          srcSet="/videos/hero-mobile-poster.webp"
          type="image/webp"
        />
        <img
          src="/videos/hero-desktop-poster.webp"
          alt="نمای پنجره پرواز به لندن برای شروع داستان مکالمه با هوش مصنوعی"
          width={1280}
          height={720}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-[center_35%] sm:object-center"
        />
      </picture>

      {/* Deferred Ambient Background Video */}
      {videoSrc ? (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 w-full h-full object-cover object-[center_35%] sm:object-center pointer-events-none z-0 transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          src={videoSrc}
        />
      ) : null}

      {/* Localized Top Scrim (only behind navbar) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070A12]/72 via-[#070A12]/25 to-transparent z-10 pointer-events-none"
      />

      {/* Localized Bottom Scrim (keeps upper ~50% of mobile video bright & unobstructed) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[62%] sm:h-[58%] bg-gradient-to-t from-[#070A12] via-[#070A12]/72 via-40% to-transparent z-10 pointer-events-none"
      />

      {/* Subtle Desktop-Only RTL Start Scrim */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 bg-gradient-to-l from-[#070A12]/65 via-[#070A12]/18 to-transparent z-10 pointer-events-none"
      />

      {/* Minimal, Airy Content Docked in Lower Clearing */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl text-right">
          {/* Animated 5-Bar Audio Identity Motif */}
          <div
            aria-hidden="true"
            className="hero-enter inline-flex items-center gap-1.5 h-6 mb-4 sm:mb-5"
            style={{ '--hero-delay': '40ms' } as React.CSSProperties}
          >
            {WAVE_BARS.map((bar, idx) => (
              <span
                key={idx}
                className="wave-bar w-1 rounded-full bg-gradient-to-b from-[#38CBE8] to-[#818CF8]"
                style={{
                  height: `${bar.height}px`,
                  animationDelay: bar.delay,
                }}
              />
            ))}
          </div>

          <h1
            style={{ '--hero-delay': '100ms' } as React.CSSProperties}
            className="hero-enter text-[clamp(1.85rem,4.4vw,3.45rem)] font-black leading-[1.42] sm:leading-[1.35] text-[#F8FAFC] tracking-tight mb-4 sm:mb-5 text-balance"
          >
            مکالمه با هوش مصنوعی
            <span className="block mt-1.5 sm:mt-2.5 font-extrabold hero-gradient-text">
              اسپیکینگ انگلیسی در دل داستان
            </span>
          </h1>

          <p
            style={{ '--hero-delay': '170ms' } as React.CSSProperties}
            className="hero-enter text-[14px] sm:text-[16px] text-[#DCE4F0] max-w-lg leading-[1.9] mb-7 sm:mb-9 font-normal text-pretty"
          >
            در لندن داستان بسازید، با صدای طبیعی حرف بزنید و هم‌زمان گرامر و لغت یاد بگیرید.
          </p>

          <div
            style={{ '--hero-delay': '240ms' } as React.CSSProperties}
            className="hero-enter flex flex-wrap items-center gap-5 sm:gap-6"
          >
            <SparkleShimmerButton onClick={onLaunchApp} variant="primary">
              <Play className="w-4 h-4 fill-current text-[#38CBE8]" aria-hidden="true" />
              <span>شروع ۲ مرحله رایگان</span>
            </SparkleShimmerButton>

            <a
              href="#leitner"
              className="inline-flex items-center justify-center min-h-[44px] px-1 text-[14px] font-semibold text-[#D4DCE8] hover:text-white underline underline-offset-8 decoration-white/30 hover:decoration-[#38CBE8] transition-colors"
            >
              دموی دیکشنری
            </a>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Cue on Desktop/Tablet */}
      <a
        href="#stats"
        aria-label="مشاهده بخش بعدی"
        className="hidden sm:inline-flex items-center justify-center absolute bottom-5 left-1/2 -translate-x-1/2 z-20 w-10 h-10 rounded-full text-white/60 hover:text-[#38CBE8] transition-colors scroll-cue"
      >
        <ChevronDown className="w-5 h-5" aria-hidden="true" />
      </a>
    </section>
  );
};
