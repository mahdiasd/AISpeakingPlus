import React from 'react';
import { Reveal } from './Reveal';

const HIGHLIGHTS = [
  {
    title: '۶ فاز داستانی در لندن',
    detail: 'از کنترل مرزی فرودگاه تا دانشگاه و مصاحبه کاری.',
  },
  {
    title: 'مکالمه صوتی و متنی',
    detail: 'با میکروفون حرف بزنید یا تایپ کنید و پاسخ صوتی بشنوید.',
  },
  {
    title: 'جعبه لایتنر ۵ خانه‌ای',
    detail: 'ذخیره کلمه‌ها از دل مکالمه و مرور زمان‌بندی‌شده.',
  },
  {
    title: 'نسخه وب و اندروید',
    detail: 'مستقیم در مرورگر باز می‌شود؛ نسخه کافه‌بازار هم هست.',
  },
];

export const LandingStats: React.FC = () => {
  return (
    <section
      className="border-y border-white/[0.08] bg-[#0D1118]"
      aria-label="خلاصه ویژگی‌های برنامه"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item, idx) => (
            <div
              key={item.title}
              className={`py-5 sm:py-6 border-white/[0.08] ${
                idx > 0 ? 'border-t' : ''
              } ${
                idx === 1 ? 'sm:border-t-0' : ''
              } ${
                idx % 2 === 1 ? 'sm:border-r sm:pr-6' : 'sm:pl-6'
              } lg:border-t-0 ${
                idx > 0 ? 'lg:border-r lg:pr-6' : 'lg:pr-0'
              } ${
                idx < HIGHLIGHTS.length - 1 ? 'lg:pl-6' : 'lg:pl-0'
              }`}
            >
              <div className="text-[15px] font-bold text-[#F3F5F8] mb-1">{item.title}</div>
              <p className="text-[13px] text-[#94A3B8] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
};
