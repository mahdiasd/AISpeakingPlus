import React, { useState, useEffect } from 'react';

interface LandingHeroProps {
  onLaunchApp: () => void;
}

const MOBILE_BREAKPOINT = '(max-width: 767px)';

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
    <section className="relative w-full min-h-[600px] sm:min-h-[660px] lg:min-h-[82svh] flex items-end overflow-hidden bg-[#0A0D12] pt-28 pb-14 sm:pb-20">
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
          className="w-full h-full object-cover object-center"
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
          className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none z-0 transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          src={videoSrc}
        />
      ) : null}

      {/* Strong editorial scrim anchored at RTL start (right) and bottom for >= 4.5:1 text contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0A0D12] via-[#0A0D12]/65 to-[#0A0D12]/35 z-10 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-l from-[#0A0D12]/90 via-[#0A0D12]/45 to-transparent z-10 pointer-events-none"
      />

      {/* Right-aligned (RTL start) editorial hero stack without eyebrow pill */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-3xl text-right">
          {/* Audio-wave identity motif (pulled from the logo mark) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 14"
            fill="none"
            className="hero-enter w-24 h-3.5 mb-5 text-[#22B8D8]"
            style={{ '--hero-delay': '40ms' } as React.CSSProperties}
          >
            <path
              d="M2 7C12 7 14 2 22 2C30 2 34 12 42 12C50 12 54 1 62 1C70 1 74 11 82 11C90 11 94 4 102 4C108 4 112 7 118 7"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>

          <h1
            style={{ '--hero-delay': '90ms' } as React.CSSProperties}
            className="hero-enter text-[clamp(1.9rem,4.3vw,3.35rem)] font-black leading-[1.24] text-[#F3F5F8] tracking-tight mb-4 sm:mb-5 text-balance"
          >
            مکالمه با هوش مصنوعی
            <span className="block mt-1.5 font-extrabold text-[#38CBE8]">
              اسپیکینگ انگلیسی در دل داستان
            </span>
          </h1>

          <p
            style={{ '--hero-delay': '160ms' } as React.CSSProperties}
            className="hero-enter text-[15px] sm:text-[17px] text-[#DCE3EC] max-w-xl leading-relaxed mb-7 sm:mb-8 font-normal text-pretty"
          >
            در نقش یک دانشجوی تازه‌وارد در لندن با شخصیت‌های هوش مصنوعی انگلیسی حرف بزنید. ایراد گرامری هر جمله همان لحظه با توضیح فارسی اصلاح می‌شود و کلمه‌های جدید مستقیم به جعبه لایتنر می‌روند.
          </p>

          <div
            style={{ '--hero-delay': '230ms' } as React.CSSProperties}
            className="hero-enter flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5"
          >
            <button
              type="button"
              onClick={onLaunchApp}
              className="w-full sm:w-auto px-8 min-h-[50px] btn-primary-landing font-extrabold text-[15px] rounded-xl inline-flex items-center justify-center"
            >
              شروع ۲ مرحله رایگان
            </button>

            <a
              href="#leitner"
              className="inline-flex items-center justify-center sm:justify-start min-h-[44px] text-sm font-semibold text-[#C7D0DC] hover:text-white underline underline-offset-8 decoration-white/25 hover:decoration-[#38CBE8] transition-colors"
            >
              تجربه دیکشنری داخل مکالمه
            </a>
          </div>

          <p
            style={{ '--hero-delay': '290ms' } as React.CSSProperties}
            className="hero-enter mt-6 text-xs sm:text-[13px] text-[#A7B3C5]"
          >
            بدون نیاز به نصب روی گوشی و کامپیوتر • همراه با نسخه اندروید کافه‌بازار
          </p>
        </div>
      </div>
    </section>
  );
};
