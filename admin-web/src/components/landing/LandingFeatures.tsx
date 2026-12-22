import React from 'react';
import { Reveal } from './Reveal';

const STORY_PHASES = [
  { num: '۰۱', label: 'پرواز و فرودگاه لندن' },
  { num: '۰۲', label: 'خرید سیم‌کارت و رفت‌وآمد' },
  { num: '۰۳', label: 'خوابگاه و هم‌اتاقی' },
  { num: '۰۴', label: 'کافه و خرید روزمره' },
  { num: '۰۵', label: 'کلاس دانشگاه و ارائه' },
  { num: '۰۶', label: 'مصاحبه کاری و زندگی' },
];

const SUPPORTING_FEATURES = [
  {
    num: '۰۱',
    title: 'مکالمه با صداهای طبیعی آمریکایی و بریتانیایی',
    desc: 'با میکروفون حرف بزنید یا بنویسید تا شخصیت داستان با صدای طبیعی پاسخ دهد. هر جا هم متوجه نشدید، با یک لمس ترجمه فارسی پیام را ببینید.',
  },
  {
    num: '۰۲',
    title: 'اصلاح گرامر جمله‌ها زیر هر پیام',
    desc: 'بعد از ارسال هر پیام، اگر ایراد گرامری یا ساختاری وجود داشته باشد، شکل درست جمله همراه با توضیح کوتاه فارسی همان‌جا نمایش داده می‌شود.',
  },
  {
    num: '۰۳',
    title: 'دیکشنری داخل مکالمه و مرور لایتنر',
    desc: 'روی هر کلمه یا عبارت در پیام‌ها ضربه بزنید تا معنی آن در همان جمله، فونتیک و تلفظ صوتی‌اش نمایش داده شود و به جعبه لایتنر ۵ خانه‌ای اضافه شود.',
  },
  {
    num: '۰۴',
    title: 'راهنمای جمله وقتی کلمه کم می‌آورید',
    desc: 'اگر ندانستید چه جوابی بدهید، دکمه راهنما یک جمله آماده متناسب با سطح خودتان همراه با معنی فارسی پیشنهاد می‌دهد تا گفتگو متوقف نشود.',
  },
  {
    num: '۰۵',
    title: 'آزمون تعیین سطح رایگان ۲۰ سؤالی',
    desc: 'سطحتان از A1 تا C1 سنجیده می‌شود تا مکالمه متناسب با توان شما پیش برود. هر زمان هم بخواهید می‌توانید سطح را خودتان تغییر دهید.',
  },
];

export const LandingFeatures: React.FC = () => {
  return (
    <section
      id="features"
      className="scroll-mt-24 py-16 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8"
    >
      {/* Asymmetric Section Header */}
      <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end mb-12 sm:mb-14">
        <div className="lg:col-span-7">
          <h2 className="text-[clamp(1.6rem,3.6vw,2.5rem)] font-extrabold text-[#F3F5F8] leading-[1.25] text-balance">
            در AISpeaking چه امکاناتی برای مکالمه با هوش مصنوعی دارید؟
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-[#A7B3C5] text-[14px] sm:text-[15px] leading-relaxed">
            به‌جای تمرین‌های پراکنده، همه‌چیز در یک مسیر داستانی پیوسته کنار هم قرار گرفته است تا کم‌کم حرف زدن برایتان عادی شود.
          </p>
        </div>
      </Reveal>

      {/* Flagship Feature: London Story Journey (visually distinct horizontal block) */}
      <Reveal className="surface-panel rounded-2xl p-6 sm:p-8 lg:p-10 mb-10 sm:mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#38CBE8] mb-2">مسیر اصلی برنامه</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#F3F5F8] mb-3 leading-snug">
              ماجراجویی داستانی در لندن
            </h3>
            <p className="text-[14px] text-[#A7B3C5] leading-relaxed">
              در نقش یک دانشجوی تازه‌وارد وارد لندن می‌شوید و موقعیت‌های واقعی روزمره را با شخصیت‌های داستان به زبان انگلیسی پیش می‌برید. دو مرحله اول کاملاً رایگان است.
            </p>
          </div>

          <div className="lg:col-span-7">
            <ol className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
              {STORY_PHASES.map((phase) => (
                <li
                  key={phase.num}
                  className="border-t border-white/10 pt-3 text-right"
                >
                  <span className="block text-xs font-bold text-[#38CBE8] mb-1">
                    {phase.num}
                  </span>
                  <span className="text-[13px] sm:text-[14px] font-medium text-[#E5EBF2]">
                    {phase.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Reveal>

      {/* Supporting Features: Clean Hairline-Divided Editorial List (NO copy-paste card grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 lg:gap-x-16">
        {SUPPORTING_FEATURES.map((feature, idx) => (
          <Reveal
            key={feature.num}
            delayMs={(idx % 2) * 50}
            className="border-t border-white/10 py-6 sm:py-7 flex items-start gap-4"
          >
            <span className="text-[13px] font-bold text-[#38CBE8] shrink-0 mt-1 tabular-nums">
              {feature.num}
            </span>
            <div>
              <h3 className="text-[16px] sm:text-[17px] font-bold text-[#F3F5F8] mb-2">
                {feature.title}
              </h3>
              <p className="text-[13px] sm:text-[14px] text-[#A7B3C5] leading-relaxed">
                {feature.desc}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
};
