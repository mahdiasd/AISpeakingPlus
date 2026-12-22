import React from 'react';
import { Compass, Mic, Layers, Globe } from 'lucide-react';
import { Reveal } from './Reveal';

const STATS = [
  {
    icon: Compass,
    value: 'مراحل داستانی دنباله‌دار',
    label: 'سفر و زندگی دانشجویی در لندن در ۶ فاز؛ از فرودگاه تا دانشگاه و کار.',
    color: 'text-indigo-400',
  },
  {
    icon: Mic,
    value: 'مکالمه صوتی و متنی',
    label: 'با میکروفون حرف بزنید یا تایپ کنید و پاسخ شخصیت داستان را با صدای طبیعی بشنوید.',
    color: 'text-cyan-400',
  },
  {
    icon: Layers,
    value: 'جعبه لایتنر ۵ خانه‌ای',
    label: 'کلمه‌های تازه را وسط مکالمه معنی کنید و با مرور زمان‌بندی‌شده در ذهن تثبیت کنید.',
    color: 'text-amber-400',
  },
  {
    icon: Globe,
    value: 'همیشه در دسترس',
    label: 'مستقیم در مرورگر گوشی، تبلت یا کامپیوتر باز می‌شود؛ نسخه اندروید هم در کافه‌بازار هست.',
    color: 'text-emerald-400',
  },
];

export const LandingStats: React.FC = () => {
  return (
    <section className="relative z-20 pt-14 sm:pt-20 pb-4 max-w-6xl mx-auto px-4" aria-label="ویژگی‌های کلیدی">
      <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 p-4 sm:p-5 rounded-3xl apple-glass shadow-2xl">
        {STATS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Reveal
              key={item.value}
              delayMs={idx * 60}
              className="landing-card flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/15"
            >
              <div className={`p-2.5 rounded-xl bg-white/5 border border-white/10 shrink-0 ${item.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold text-white mb-1">
                  {item.value}
                </div>
                <div className="text-xs text-slate-400 leading-relaxed font-normal">
                  {item.label}
                </div>
              </div>
            </Reveal>
          );
        })}
      </Reveal>
    </section>
  );
};
