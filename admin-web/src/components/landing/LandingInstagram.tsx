import React from 'react';
import { CONTACT_INFO } from './landingData';
import { Reveal } from './Reveal';

const TOPICS = [
  'نکته‌های کوتاه تلفظ و لهجه',
  'اصطلاحات روزمره و جمله‌های کاربردی مکالمه',
  'اطلاع‌رسانی مراحل و آپدیت‌های جدید برنامه',
];

export const LandingInstagram: React.FC = () => {
  return (
    <section
      id="instagram"
      className="scroll-mt-24 py-14 sm:py-20 bg-[#0D1118] border-y border-white/[0.07]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Primary Copy & ONE single Instagram CTA (no duplicate side-by-side buttons) */}
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(1.45rem,3vw,2.1rem)] font-extrabold text-[#F3F5F8] leading-snug mb-3 text-balance">
              نکته‌های کوتاه مکالمه انگلیسی در اینستاگرام{' '}
              <bdi className="bidi-ltr font-inter text-[#38CBE8] font-bold whitespace-nowrap">
                {CONTACT_INFO.instagramHandle}
              </bdi>
            </h2>
            <p className="text-[#A7B3C5] text-[14px] sm:text-[15px] leading-relaxed max-w-2xl mb-6">
              پست‌ها و استوری‌های پیج رسمی AISpeaking برای مرور کوتاه روزانه و ارتباط مستقیم با تیم برنامه منتشر می‌شود.
            </p>

            <a
              href={CONTACT_INFO.instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 min-h-[48px] rounded-xl btn-outline-landing font-bold text-[14px]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px] text-[#38CBE8]"
                aria-hidden="true"
              >
                <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
              </svg>
              <span>مشاهده صفحه اینستاگرام</span>
            </a>
          </div>

          {/* Static Informative Preview Panel (NOT a redundant link to the same URL) */}
          <div className="lg:col-span-5 surface-panel rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-3.5 pb-4 mb-4 border-b border-white/[0.08]">
              <div className="w-11 h-11 rounded-full bg-[#0A0D12] border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/logo-96.webp"
                  width={32}
                  height={32}
                  alt="لوگوی صفحه اینستاگرام AISpeaking"
                  loading="lazy"
                  decoding="async"
                  className="w-8 h-8 object-contain"
                />
              </div>
              <div className="min-w-0">
                <bdi className="bidi-ltr block font-inter font-bold text-[15px] text-[#F3F5F8] truncate">
                  aispeaking.ir
                </bdi>
                <span className="block text-xs text-[#94A3B8]">
                  صفحه رسمی AISpeaking در اینستاگرام
                </span>
              </div>
            </div>

            <ul className="divide-y divide-white/[0.07] text-[13px] text-[#C7D0DC]">
              {TOPICS.map((topic) => (
                <li key={topic} className="py-2.5 first:pt-0 last:pb-0">
                  {topic}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
