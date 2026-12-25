import React from 'react';
import { AudioLines, CheckCircle2, BookOpen, Lightbulb, Award } from 'lucide-react';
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
    title: 'مکالمه با صداهای طبیعی آمریکایی و بریتانیایی',
    desc: 'با میکروفون حرف بزنید یا بنویسید تا شخصیت داستان با صدای طبیعی پاسخ دهد. هر جا هم متوجه نشدید، با یک لمس ترجمه فارسی پیام را ببینید.',
    icon: AudioLines,
    accent: 'text-[#38CBE8] bg-[#22B8D8]/12 border-[#22B8D8]/25',
  },
  {
    title: 'اصلاح گرامر جمله‌ها زیر هر پیام',
    desc: 'بعد از ارسال هر پیام، اگر ایراد گرامری یا ساختاری وجود داشته باشد، شکل درست جمله همراه با توضیح کوتاه فارسی همان‌جا نمایش داده می‌شود.',
    icon: CheckCircle2,
    accent: 'text-[#6EE7B7] bg-[#10B981]/12 border-[#10B981]/25',
  },
  {
    title: 'دیکشنری داخل مکالمه و مرور لایتنر',
    desc: 'روی هر کلمه یا عبارت در پیام‌ها ضربه بزنید تا معنی آن در همان جمله، فونتیک و تلفظ صوتی‌اش نمایش داده شود و به جعبه لایتنر ۵ خانه‌ای اضافه شود.',
    icon: BookOpen,
    accent: 'text-[#818CF8] bg-[#6366F1]/14 border-[#6366F1]/25',
  },
  {
    title: 'راهنمای جمله وقتی کلمه کم می‌آورید',
    desc: 'اگر ندانستید چه جوابی بدهید، دکمه راهنما یک جمله آماده متناسب با سطح خودتان همراه با معنی فارسی پیشنهاد می‌دهد تا گفتگو متوقف نشود.',
    icon: Lightbulb,
    accent: 'text-[#FCD34D] bg-[#F59E0B]/12 border-[#F59E0B]/25',
  },
  {
    title: 'آزمون تعیین سطح رایگان ۲۰ سؤالی',
    desc: 'سطحتان از A1 تا C1 سنجیده می‌شود تا مکالمه متناسب با توان شما پیش برود. هر زمان هم بخواهید می‌توانید سطح را خودتان تغییر دهید.',
    icon: Award,
    accent: 'text-[#C4B5FD] bg-[#8B5CF6]/14 border-[#8B5CF6]/25',
  },
];

export const LandingFeatures: React.FC = () => {
  return (
    <section
      id="features"
      className="scroll-mt-24 py-20 sm:py-28 lg:py-32 max-w-7xl mx-auto px-5 sm:px-8"
    >
      {/* Asymmetric Section Header */}
      <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-end mb-14 sm:mb-16">
        <div className="lg:col-span-7">
          <p className="text-[13px] font-bold text-[#38CBE8] mb-3">امکانات کلیدی</p>
          <h2 className="text-[clamp(1.65rem,3.6vw,2.55rem)] font-extrabold text-[#F8FAFC] leading-[1.45] text-balance">
            در AISpeaking چه امکاناتی برای مکالمه با هوش مصنوعی دارید؟
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-[#A7B4C9] text-[14px] sm:text-[15px] leading-[1.95]">
            به‌جای تمرین‌های پراکنده، همه‌چیز در یک مسیر داستانی پیوسته کنار هم قرار گرفته است تا کم‌کم حرف زدن برایتان عادی شود.
          </p>
        </div>
      </Reveal>

      {/* Flagship Feature: London Story Journey */}
      <Reveal className="relative overflow-hidden rounded-3xl p-7 sm:p-10 lg:p-12 mb-14 sm:mb-16 border border-[#22B8D8]/25 bg-gradient-to-bl from-[#131E33] via-[#0F1524] to-[#0D1322]">
        <div
          aria-hidden="true"
          className="ambient-glow-cyan pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full"
        />
        <div
          aria-hidden="true"
          className="ambient-glow-indigo pointer-events-none absolute -bottom-28 -left-24 w-80 h-80 rounded-full"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#22B8D8]/12 text-[#38CBE8] border border-[#22B8D8]/30 mb-4">
              مسیر اصلی برنامه
            </span>
            <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#F8FAFC] mb-4 leading-[1.45]">
              ماجراجویی داستانی در لندن
            </h3>
            <p className="text-[14px] sm:text-[15px] text-[#B4C0D4] leading-[1.95]">
              در نقش یک دانشجوی تازه‌وارد وارد لندن می‌شوید و موقعیت‌های واقعی روزمره را با شخصیت‌های داستان به زبان انگلیسی پیش می‌برید. دو مرحله اول کاملاً رایگان است.
            </p>
          </div>

          <div className="lg:col-span-7">
            <ol className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {STORY_PHASES.map((phase) => (
                <li
                  key={phase.num}
                  className="card-hover-glow rounded-2xl border border-white/[0.09] bg-[#0A0F1D]/80 p-4 sm:p-5 text-right overflow-hidden"
                >
                  <span className="inline-flex items-center justify-center text-xs font-extrabold text-[#38CBE8] bg-[#22B8D8]/12 border border-[#22B8D8]/25 rounded-lg px-2 py-0.5 mb-3 tabular-nums">
                    {phase.num}
                  </span>
                  <span className="block text-[13px] sm:text-[14px] font-semibold text-[#E8EEF6] leading-[1.65]">
                    {phase.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Reveal>

      {/* Supporting Features: Airy Editorial Grid with Tinted Icons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 lg:gap-x-16">
        {SUPPORTING_FEATURES.map((feature, idx) => {
          const Icon = feature.icon;
          return (
            <Reveal
              key={feature.title}
              delayMs={(idx % 2) * 70}
              className="border-t border-white/[0.09] py-8 sm:py-9 flex items-start gap-5"
            >
              <span
                className={`w-11 h-11 rounded-2xl border inline-flex items-center justify-center shrink-0 mt-0.5 ${feature.accent}`}
                aria-hidden="true"
              >
                <Icon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-[16px] sm:text-[18px] font-bold text-[#F8FAFC] mb-2.5 leading-[1.5]">
                  {feature.title}
                </h3>
                <p className="text-[13.5px] sm:text-[14.5px] text-[#A7B4C9] leading-[1.95]">
                  {feature.desc}
                </p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
};
