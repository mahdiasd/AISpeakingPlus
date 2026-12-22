import React from 'react';
import { ArrowLeft, Mic, Sparkles, BookOpen, Compass, ExternalLink } from 'lucide-react';
import { CONTACT_INFO } from './landingData';
import { Reveal } from './Reveal';

const CONTENT_PILLARS = [
  {
    icon: Mic,
    title: 'اصلاح تلفظ و لهجه',
    subtitle: 'نکته‌های کوتاه و کاربردی',
    accent: 'from-pink-500/25 to-rose-500/15 text-pink-300 border-pink-400/25',
  },
  {
    icon: BookOpen,
    title: 'اصطلاحات روزمره لندن',
    subtitle: 'جمله‌های طبیعی در مکالمه',
    accent: 'from-fuchsia-500/25 to-purple-500/15 text-fuchsia-300 border-fuchsia-400/25',
  },
  {
    icon: Compass,
    title: 'خبرهای مراحل جدید',
    subtitle: 'آپدیت‌های داستان و برنامه',
    accent: 'from-amber-500/25 to-orange-500/15 text-amber-300 border-amber-400/25',
  },
];

const InstagramGlyph: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const LandingInstagram: React.FC = () => {
  return (
    <section
      id="instagram"
      className="scroll-mt-24 py-16 sm:py-20 max-w-6xl mx-auto px-5 sm:px-8 relative [content-visibility:auto] [contain-intrinsic-size:520px]"
    >
      {/* Subtle ambient glow (compositor only) */}
      <div className="ambient-float pointer-events-none absolute -top-10 right-1/4 w-72 h-72 bg-fuchsia-500/12 rounded-full blur-[110px]" />
      <div className="ambient-float-alt pointer-events-none absolute -bottom-10 left-1/4 w-64 h-64 bg-amber-500/10 rounded-full blur-[110px]" />

      <Reveal className="relative rounded-3xl apple-glass p-6 sm:p-10 lg:p-12 overflow-hidden border border-white/15 shadow-2xl">
        {/* Soft gradient top edge accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-fuchsia-400/60 to-transparent"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Copy & CTA column (Start in RTL) */}
          <div className="lg:col-span-7 text-center lg:text-right">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full apple-pill text-pink-200 text-xs font-semibold mb-5">
              <InstagramGlyph className="w-3.5 h-3.5 text-pink-300" />
              <span>صفحه رسمی اینستاگرام</span>
              <span className="text-white/30">•</span>
              <bdi className="bidi-ltr font-inter font-semibold text-white">
                {CONTACT_INFO.instagramHandle}
              </bdi>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight mb-4 text-balance">
              نکته‌های کوتاه{' '}
              <span className="bg-gradient-to-l from-amber-300 via-pink-400 to-fuchsia-400 bg-clip-text text-transparent">
                مکالمه و اسپیکینگ
              </span>{' '}
              را در اینستاگرام دنبال کنید
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-7 max-w-xl mx-auto lg:mx-0">
              هر وقت فرصت کوتاه داشتید، با پست‌ها و استوری‌های پیج رسمی AISpeaking عبارت‌های کاربردی انگلیسی، نکته‌های تلفظ و خبرهای مراحل جدید را ببینید و با تیم پشتیبانی مستقیم در ارتباط باشید.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
              <a
                href={CONTACT_INFO.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full font-extrabold text-sm sm:text-[15px] text-white bg-gradient-to-l from-amber-500 via-pink-500 to-fuchsia-600 shadow-lg shadow-pink-500/25 transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97] group"
              >
                <InstagramGlyph className="w-4 h-4" />
                <span>دنبال کردن در اینستاگرام</span>
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </a>

              <a
                href={CONTACT_INFO.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full apple-btn-glass text-xs sm:text-sm font-semibold"
              >
                <bdi className="bidi-ltr font-inter">{CONTACT_INFO.instagramHandle}</bdi>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
              </a>
            </div>
          </div>

          {/* Profile Preview Card (End in RTL) */}
          <div className="lg:col-span-5">
            <a
              href={CONTACT_INFO.instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-card block rounded-3xl bg-[#0B0F17]/80 border border-white/10 p-5 sm:p-6 hover:border-pink-400/40 group"
              aria-label="باز کردن صفحه اینستاگرام AISpeaking"
            >
              {/* Card Header */}
              <div className="flex items-center gap-4 pb-5 border-b border-white/10">
                <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-fuchsia-600 shrink-0 transition-transform duration-300 group-hover:scale-105">
                  <div className="w-14 h-14 rounded-full bg-[#0B0F17] p-2 flex items-center justify-center">
                    <img
                      src="/logo-96.webp"
                      width={40}
                      height={40}
                      alt="لوگوی صفحه اینستاگرام AISpeaking"
                      loading="lazy"
                      decoding="async"
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <div className="flex items-center gap-1.5">
                    <bdi className="bidi-ltr font-inter font-extrabold text-base text-white truncate">
                      aispeaking.ir
                    </bdi>
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">
                    تمرین مکالمه انگلیسی با هوش مصنوعی
                  </p>
                </div>
              </div>

              {/* 3 Content Pillar Tiles */}
              <div className="grid grid-cols-3 gap-2.5 mt-5">
                {CONTENT_PILLARS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className={`rounded-2xl bg-gradient-to-b border p-3 text-center flex flex-col items-center justify-center gap-1.5 ${item.accent}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-bold text-white leading-tight">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate-300/80 leading-tight hidden sm:block">
                        {item.subtitle}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Subtle bottom prompt */}
              <div className="mt-5 flex items-center justify-between text-xs text-slate-400 group-hover:text-pink-200 transition-colors">
                <span>مشاهده پیج و استوری‌ها</span>
                <bdi className="bidi-ltr font-inter text-[11px] text-slate-500 group-hover:text-pink-300 transition-colors">
                  instagram.com/aispeaking.ir
                </bdi>
              </div>
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
};
