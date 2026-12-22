import React, { useState, useEffect } from 'react';
import { Play, Sparkles, ChevronDown } from 'lucide-react';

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
    const slowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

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
    <section className="relative w-full h-[100svh] min-h-[580px] overflow-hidden flex flex-col items-center justify-center text-center px-4 select-none bg-[#0B0F17]">
      {/* Immediate LCP Poster Picture (zero layout shift, ~18KB WebP) */}
      <picture className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <source media={MOBILE_BREAKPOINT} srcSet="/videos/hero-mobile-poster.webp" type="image/webp" />
        <img
          src="/videos/hero-desktop-poster.webp"
          alt="فضای پرواز به لندن برای تمرین مکالمه با هوش مصنوعی"
          width={1280}
          height={720}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover"
        />
      </picture>

      {/* Deferred Ambient Background Video (cross-fades in once playable) */}
      {videoSrc ? (
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-0 transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          src={videoSrc}
        />
      ) : null}

      {/* Glass & Dark Gradient Overlays for high readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-[#0B0F17] z-10 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(11,15,23,0.72)_100%)] z-10 pointer-events-none" />

      {/* Hero Content */}
      <div className="relative z-20 max-w-4xl mx-auto flex flex-col items-center justify-center pt-10 sm:pt-14 px-2">
        {/* Pill Badge */}
        <div
          style={{ '--hero-delay': '40ms' } as React.CSSProperties}
          className="hero-enter hidden sm:inline-flex items-center gap-2 px-4 py-1.5 rounded-full apple-pill text-cyan-300 text-xs sm:text-sm font-medium mb-6 shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          <span>تمرین مکالمه انگلیسی در دل یک داستان واقعی</span>
        </div>

        {/* Main Headline (H1 with target keyword) */}
        <h1
          style={{ '--hero-delay': '120ms' } as React.CSSProperties}
          className="hero-enter text-[30px] sm:text-[54px] font-black leading-[1.3] text-white tracking-tight mb-4 sm:mb-5 text-balance"
        >
          مکالمه با هوش مصنوعی
          <span className="block mt-1.5 sm:mt-2 font-extrabold bg-gradient-to-l from-cyan-300 via-sky-200 to-white bg-clip-text text-transparent">
            اسپیکینگ انگلیسی بدون استرس
          </span>
        </h1>

        {/* Secondary Paragraph */}
        <p
          style={{ '--hero-delay': '200ms' } as React.CSSProperties}
          className="hero-enter text-[14px] sm:text-[17px] text-white/85 max-w-2xl mx-auto leading-relaxed mb-7 sm:mb-8 font-normal text-pretty"
        >
          در مراحل داستانی واقعی با شخصیت‌های هوش مصنوعی انگلیسی حرف بزنید؛ هر جا جمله‌تان ایراد داشت شکل درستش را با توضیح فارسی ببینید و کلمه‌های جدید را همان لحظه به جعبه لایتنر بفرستید.
        </p>

        {/* Action Button */}
        <div
          style={{ '--hero-delay': '280ms' } as React.CSSProperties}
          className="hero-enter w-full sm:w-auto flex items-center justify-center"
        >
          <button
            onClick={onLaunchApp}
            className="w-full sm:w-auto px-8 sm:px-9 py-3.5 sm:py-4 apple-btn-primary font-extrabold text-[15px] sm:text-[16px] rounded-full flex items-center justify-center gap-2.5 cursor-pointer shadow-2xl"
          >
            <Play className="w-4 h-4 fill-black text-black" />
            <span>شروع رایگان (مرحله ۱ و ۲)</span>
          </button>
        </div>
      </div>

      {/* Subtle Scroll Cue */}
      <a
        href="#features"
        aria-label="مشاهده امکانات"
        className="scroll-cue absolute bottom-6 left-1/2 -translate-x-1/2 z-20 p-2 rounded-full text-white/70 hover:text-white transition-colors"
      >
        <ChevronDown className="w-5 h-5" />
      </a>
    </section>
  );
};
