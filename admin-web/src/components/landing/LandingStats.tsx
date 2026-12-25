import React from 'react';
import { Map, Mic, Layers, Smartphone } from 'lucide-react';
import { Reveal } from './Reveal';

const HIGHLIGHTS = [
  {
    title: '۶ فاز داستانی در لندن',
    detail: 'از کنترل مرزی فرودگاه تا دانشگاه و مصاحبه کاری.',
    icon: Map,
    accent: 'text-[#38CBE8] bg-[#22B8D8]/12 border-[#22B8D8]/25',
  },
  {
    title: 'مکالمه صوتی و متنی',
    detail: 'با میکروفون حرف بزنید یا تایپ کنید و پاسخ صوتی بشنوید.',
    icon: Mic,
    accent: 'text-[#818CF8] bg-[#6366F1]/14 border-[#6366F1]/25',
  },
  {
    title: 'جعبه لایتنر ۵ خانه‌ای',
    detail: 'ذخیره کلمه‌ها از دل مکالمه و مرور زمان‌بندی‌شده.',
    icon: Layers,
    accent: 'text-[#C4B5FD] bg-[#8B5CF6]/14 border-[#8B5CF6]/25',
  },
  {
    title: 'نسخه وب و اندروید',
    detail: 'مستقیم در مرورگر باز می‌شود؛ نسخه کافه‌بازار هم هست.',
    icon: Smartphone,
    accent: 'text-[#6EE7B7] bg-[#10B981]/12 border-[#10B981]/25',
  },
];

export const LandingStats: React.FC = () => {
  return (
    <section
      id="stats"
      className="scroll-mt-20 border-y border-white/[0.08] bg-[#0B101B]"
      aria-label="خلاصه ویژگی‌های برنامه"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal
                key={item.title}
                delayMs={idx * 70}
                className={`py-7 sm:py-9 border-white/[0.08] flex items-start gap-4 ${
                  idx > 0 ? 'border-t' : ''
                } ${idx === 1 ? 'sm:border-t-0' : ''} ${
                  idx % 2 === 1 ? 'sm:border-r sm:pr-7' : 'sm:pl-7'
                } lg:border-t-0 ${idx > 0 ? 'lg:border-r lg:pr-7' : 'lg:pr-0'} ${
                  idx < HIGHLIGHTS.length - 1 ? 'lg:pl-7' : 'lg:pl-0'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center shrink-0 mt-0.5 ${item.accent}`}
                  aria-hidden="true"
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <div>
                  <div className="text-[15px] font-bold text-[#F8FAFC] mb-1.5 leading-snug">
                    {item.title}
                  </div>
                  <p className="text-[13px] text-[#9AA7BD] leading-[1.85]">{item.detail}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
