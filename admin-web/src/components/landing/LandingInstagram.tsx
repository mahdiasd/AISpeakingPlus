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
      className="scroll-mt-24 py-20 sm:py-24 bg-[#0B101B] border-y border-white/[0.07]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Primary Copy & Single Instagram CTA */}
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(1.5rem,3vw,2.15rem)] font-extrabold text-[#F8FAFC] leading-[1.5] mb-4 text-balance">
              نکته‌های کوتاه مکالمه انگلیسی در اینستاگرام{' '}
              <bdi className="bidi-ltr font-inter hero-gradient-text font-bold whitespace-nowrap">
                {CONTACT_INFO.instagramHandle}
              </bdi>
            </h2>
            <p className="text-[#A7B4C9] text-[14px] sm:text-[15px] leading-[1.95] max-w-2xl mb-7">
              پست‌ها و استوری‌های پیج رسمی AISpeaking برای مرور کوتاه روزانه و ارتباط مستقیم با تیم برنامه منتشر می‌شود.
            </p>

            <a
              href={CONTACT_INFO.instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 min-h-[48px] rounded-full btn-outline-landing font-bold text-[14px]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px] text-[#E879F9]"
                aria-hidden="true"
              >
                <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
              </svg>
              <span>مشاهده صفحه اینستاگرام</span>
            </a>
          </div>

          {/* Static Informative Preview Panel */}
          <div className="lg:col-span-5 card-hover-glow overflow-hidden surface-panel rounded-3xl p-6 sm:p-7">
            <div className="relative z-10 flex items-center gap-4 pb-5 mb-5 border-b border-white/[0.08]">
              <div className="p-[2px] rounded-full bg-gradient-to-tr from-[#F59E0B] via-[#EC4899] to-[#8B5CF6] shrink-0">
                <div className="w-11 h-11 rounded-full bg-[#070A12] p-1.5 flex items-center justify-center">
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
              </div>
              <div className="min-w-0">
                <bdi className="bidi-ltr block font-inter font-bold text-[15px] text-[#F8FAFC] truncate">
                  aispeaking.ir
                </bdi>
                <span className="block text-xs text-[#9AA7BD] mt-0.5">
                  صفحه رسمی AISpeaking در اینستاگرام
                </span>
              </div>
            </div>

            <ul className="relative z-10 divide-y divide-white/[0.07] text-[13.5px] text-[#D4DCE8]">
              {TOPICS.map((topic) => (
                <li key={topic} className="py-3 first:pt-0 last:pb-0 leading-[1.8]">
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
