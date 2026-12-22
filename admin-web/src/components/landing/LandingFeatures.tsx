import React from 'react';
import {
  Map,
  Volume2,
  SpellCheck,
  BookOpen,
  Lightbulb,
  Target,
  Sparkles,
} from 'lucide-react';
import { Reveal } from './Reveal';

const FEATURES = [
  {
    icon: Map,
    title: 'ماجراجویی داستانی در لندن',
    desc: 'به جای تمرین‌های خشک و پراکنده، در نقش یک دانشجوی تازه‌وارد در لندن قرار می‌گیرید؛ از کنترل مرزی فرودگاه و خرید سیم‌کارت تا کلاس درس و مصاحبه کاری.',
    badge: 'مسیر داستانی',
  },
  {
    icon: Volume2,
    title: 'مکالمه با صداهای طبیعی آمریکایی و بریتانیایی',
    desc: 'با میکروفون حرف بزنید یا بنویسید تا شخصیت داستان با صدای طبیعی پاسخ دهد. هر جا هم متوجه نشدید، با یک لمس ترجمه فارسی پیام را ببینید.',
    badge: 'صوت و ترجمه',
  },
  {
    icon: SpellCheck,
    title: 'اصلاح گرامر جمله‌ها زیر هر پیام',
    desc: 'بعد از ارسال هر پیام، اگر ایراد گرامری یا ساختاری وجود داشته باشد، شکل درست جمله همراه با توضیح کوتاه فارسی همان‌جا نمایش داده می‌شود.',
    badge: 'آموزش گرامر',
  },
  {
    icon: BookOpen,
    title: 'دیکشنری وسط مکالمه و جعبه لایتنر',
    desc: 'روی هر کلمه یا عبارت در پیام‌ها ضربه بزنید تا معنی آن در جمله، فونتیک و تلفظ صوتی‌اش را ببینید و با یک دکمه به جعبه لایتنر ۵ خانه‌ای اضافه کنید.',
    badge: 'مرور لغات',
  },
  {
    icon: Lightbulb,
    title: 'راهنمای هوشمند هنگام مکالمه',
    desc: 'اگر ندانستید چه جوابی بدهید، دکمه راهنما یک جمله آماده و متناسب با سطح خودتان همراه با معنی فارسی پیشنهاد می‌دهد تا گفتگو متوقف نشود.',
    badge: 'راهنمای هوشمند',
  },
  {
    icon: Target,
    title: 'آزمون تعیین سطح و امتیازگیری',
    desc: 'آزمون رایگان ۲۰ سؤالی سطحتان را از A1 تا C1 مشخص می‌کند تا مکالمه با هوش مصنوعی متناسب با توان شما پیش برود و با ستاره و امتیاز در جدول برترین‌ها رقابت کنید.',
    badge: 'شخصی‌سازی سطح',
  },
];

export const LandingFeatures: React.FC = () => {
  return (
    <section
      id="features"
      className="scroll-mt-24 py-20 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 [content-visibility:auto] [contain-intrinsic-size:700px]"
    >
      {/* Section Header */}
      <Reveal className="text-center max-w-3xl mx-auto mb-14 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full apple-pill text-indigo-300 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>امکانات واقعی برنامه</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-4">
          در AISpeaking چه امکاناتی برای مکالمه با هوش مصنوعی دارید؟
        </h2>
        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
          از تمرین اسپیکینگ در موقعیت‌های واقعی تا معنی کردن کلمه‌ها و مرور با لایتنر، همه‌چیز برای این طراحی شده که کم‌کم راه بیفتید و راحت‌تر انگلیسی حرف بزنید.
        </p>
      </Reveal>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {FEATURES.map((feature, idx) => {
          const Icon = feature.icon;
          return (
            <Reveal
              key={feature.title}
              delayMs={(idx % 3) * 65}
              className="landing-card group p-6 sm:p-7 rounded-3xl apple-glass hover:border-indigo-500/40 relative flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-300 transition-transform duration-200 group-hover:scale-105">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/5 text-slate-300 border border-white/10">
                    {feature.badge}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mb-2.5 group-hover:text-cyan-300 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-normal">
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
