import React, { useState } from 'react';
import { Volume2, Check } from 'lucide-react';
import { Reveal } from './Reveal';

interface DemoWord {
  id: string;
  word: string;
  partOfSpeech: string;
  ipa: string;
  meaning: string;
  exampleFa: string;
  before: string;
  after: string;
}

const DEMO_WORDS: DemoWord[] = [
  {
    id: 'flatmate',
    word: 'flatmate',
    partOfSpeech: 'اسم',
    ipa: '/ˈflætmeɪt/',
    meaning: 'هم‌خانه، هم‌اتاقی',
    exampleFa: 'هم‌اتاقی جدیدم خیلی صمیمی و خوش‌برخورد است.',
    before: 'My new ',
    after: ' is really friendly and helpful.',
  },
  {
    id: 'boarding-pass',
    word: 'boarding pass',
    partOfSpeech: 'عبارت اسمی',
    ipa: '/ˈbɔːrdɪŋ pæs/',
    meaning: 'کارت پرواز',
    exampleFa: 'می‌توانم کارت پرواز و گذرنامه شما را ببینم؟',
    before: 'Could I see your ',
    after: ' and passport, please?',
  },
  {
    id: 'commute',
    word: 'commute',
    partOfSpeech: 'فعل / اسم',
    ipa: '/kəˈmjuːt/',
    meaning: 'رفت‌وآمد روزانه به محل کار یا دانشگاه',
    exampleFa: 'رفت‌وآمد صبح‌ها به دانشگاه حدود بیست دقیقه طول می‌کشد.',
    before: 'My morning ',
    after: ' to campus takes about twenty minutes.',
  },
];

const LEITNER_BOXES = [
  {
    box: '۱',
    interval: '۱ روز',
    note: 'مرور اول: فردای روزی که کلمه را ذخیره کردید.',
    activeClass: 'bg-[#22B8D8]/20 border-[#22B8D8]/60 text-white',
    dotClass: 'bg-[#38CBE8]',
  },
  {
    box: '۲',
    interval: '۳ روز',
    note: 'اگر درست به خاطر آوردید، ۳ روز بعد دوباره می‌بینید.',
    activeClass: 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-white',
    dotClass: 'bg-[#38BDF8]',
  },
  {
    box: '۳',
    interval: '۷ روز',
    note: 'یادآوری هفتگی برای تثبیت در حافظه میان‌مدت.',
    activeClass: 'bg-[#6366F1]/25 border-[#818CF8]/60 text-white',
    dotClass: 'bg-[#818CF8]',
  },
  {
    box: '۴',
    interval: '۱۴ روز',
    note: 'مرور دوهفته‌ای پیش از انتقال به حافظه بلندمدت.',
    activeClass: 'bg-[#8B5CF6]/25 border-[#A78BFA]/60 text-white',
    dotClass: 'bg-[#A78BFA]',
  },
  {
    box: '۵',
    interval: '۳۰ روز',
    note: 'تثبیت بلندمدت؛ کلمه هر ماه یک بار مرور می‌شود.',
    activeClass: 'bg-[#10B981]/22 border-[#34D399]/60 text-white',
    dotClass: 'bg-[#34D399]',
  },
];

export const LandingLeitner: React.FC = () => {
  const [selectedWordId, setSelectedWordId] = useState<string>(DEMO_WORDS[0]!.id);
  const [selectedBoxIdx, setSelectedBoxIdx] = useState<number>(0);

  const activeWord = DEMO_WORDS.find((w) => w.id === selectedWordId) ?? DEMO_WORDS[0]!;
  const activeBox = LEITNER_BOXES[selectedBoxIdx] ?? LEITNER_BOXES[0]!;

  return (
    <section
      id="leitner"
      className="scroll-mt-24 py-20 sm:py-28 lg:py-32 bg-[#0B101B] border-y border-white/[0.07] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Text Column */}
        <Reveal className="lg:col-span-5">
          <p className="text-[13px] font-bold text-[#38CBE8] mb-3">یادگیری ماندگار</p>
          <h2 className="text-[clamp(1.65rem,3.4vw,2.45rem)] font-extrabold text-[#F8FAFC] mb-5 leading-[1.45] text-balance">
            کلمه‌های تازه را همان‌جا یاد بگیرید و{' '}
            <span className="hero-gradient-text">فراموش نکنید</span>
          </h2>

          <p className="text-[#A7B4C9] text-[14px] sm:text-[15px] leading-[1.95] mb-8">
            وسط گفتگو هر وقت به یک کلمه جدید برخوردید، نیازی به دیکشنری جدا نیست. روی کلمه ضربه بزنید تا معنی‌اش در جمله نمایش داده شود، تلفظش را بشنوید و مستقیم به جعبه لایتنر ۵ خانه‌ای اضافه شود.
          </p>

          <ul className="space-y-4 text-[14px] text-[#DCE4F0] leading-[1.85]">
            <li className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1.5" aria-hidden="true" />
              <span>معنی دقیق فارسی در همان جمله، همراه با فونتیک و تلفظ صوتی</span>
            </li>
            <li className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#818CF8] shrink-0 mt-1.5" aria-hidden="true" />
              <span>مرور زمان‌بندی‌شده در ۵ جعبه (۱، ۳، ۷، ۱۴ و ۳۰ روز) و افزودن دستی کلمه</span>
            </li>
            <li className="flex items-start gap-3">
              <Check className="w-4 h-4 text-[#34D399] shrink-0 mt-1.5" aria-hidden="true" />
              <span>یادآور روزانه برای کارت‌هایی که وقت مرورشان رسیده است</span>
            </li>
          </ul>
        </Reveal>

        {/* Interactive Showcase */}
        <Reveal delayMs={90} className="lg:col-span-7 w-full relative">
          {/* Soft static ambient glow behind demo card */}
          <div
            aria-hidden="true"
            className="ambient-glow-cyan pointer-events-none absolute -top-20 -right-14 w-72 h-72 rounded-full"
          />
          <div
            aria-hidden="true"
            className="ambient-glow-indigo pointer-events-none absolute -bottom-20 -left-14 w-72 h-72 rounded-full"
          />

          <div className="demo-glass relative z-10 rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Word Selector Prompt */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <span className="text-xs font-semibold text-[#D4DCE8]">
                  نمونه تعاملی دیکشنری: یک عبارت را انتخاب کنید
                </span>
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="انتخاب کلمه نمونه">
                  {DEMO_WORDS.map((item) => {
                    const active = item.id === activeWord.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedWordId(item.id)}
                        className={`bidi-ltr font-inter text-xs font-semibold px-3.5 min-h-[38px] rounded-full border transition-all duration-150 active:scale-[0.97] ${
                          active
                            ? 'bg-[#22B8D8]/20 text-[#38CBE8] border-[#22B8D8]/60 shadow-[0_0_16px_-6px_rgba(56,203,232,0.5)]'
                            : 'bg-white/[0.03] text-[#C7D0DC] border-white/10 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {item.word}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sample English Sentence */}
              <div className="rounded-2xl bg-[#070A12]/85 border border-white/[0.08] p-4 sm:p-5">
                <p className="text-[14.5px] sm:text-[15.5px] font-inter text-[#E8EEF6] bidi-ltr text-left leading-[1.8]">
                  {activeWord.before}
                  <mark className="px-1.5 py-0.5 rounded-md bg-[#22B8D8]/20 text-[#38CBE8] font-semibold border border-[#22B8D8]/40">
                    {activeWord.word}
                  </mark>
                  {activeWord.after}
                </p>
              </div>
            </div>

            {/* Live Dictionary Result */}
            <div
              key={activeWord.id}
              className="dict-swap rounded-2xl bg-[#070A12]/90 border border-white/[0.09] p-5 sm:p-6 space-y-3.5"
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-left bidi-ltr">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-lg sm:text-xl font-inter font-extrabold text-white">
                      {activeWord.word}
                    </span>
                    <span className="text-[11px] font-sans px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[#D4DCE8] border border-white/10">
                      {activeWord.partOfSpeech}
                    </span>
                  </div>
                  <div className="text-xs font-inter text-[#9AA7BD] mt-1.5 inline-flex items-center gap-2">
                    <span>{activeWord.ipa}</span>
                    <Volume2 className="w-3.5 h-3.5 text-[#38CBE8]" aria-hidden="true" />
                  </div>
                </div>

                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#0F2922] text-[#6EE7B7] border border-[#34D399]/30 shrink-0">
                  آماده افزودن به لایتنر
                </span>
              </div>

              <div className="pt-3.5 border-t border-white/[0.08]">
                <div className="text-[15px] font-bold text-[#38CBE8] mb-1.5">
                  معنی: {activeWord.meaning}
                </div>
                <p className="text-[13.5px] text-[#C7D0DC] leading-[1.85]">
                  {activeWord.exampleFa}
                </p>
              </div>
            </div>

            {/* Interactive 5 Leitner Boxes with Progressive Color Ladder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#9AA7BD]">
                <span className="font-semibold text-[#D4DCE8]">
                  فاصله مرور در ۵ جعبه لایتنر (روی هر جعبه بزنید)
                </span>
                <span className="text-[#38CBE8] font-bold inline-flex items-center gap-1.5 shrink-0">
                  <span className={`w-2 h-2 rounded-full ${activeBox.dotClass}`} aria-hidden="true" />
                  جعبه {activeBox.box}: {activeBox.interval}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2 sm:gap-2.5" role="tablist" aria-label="جعبه‌های مرور لایتنر">
                {LEITNER_BOXES.map((item, idx) => {
                  const active = idx === selectedBoxIdx;
                  return (
                    <button
                      key={item.box}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedBoxIdx(idx)}
                      className={`min-h-[56px] rounded-2xl p-2 text-center border transition-all duration-150 active:scale-[0.97] ${
                        active
                          ? item.activeClass
                          : 'bg-white/[0.03] border-white/[0.08] text-[#A7B4C9] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">جعبه {item.box}</div>
                      <div className="text-[11px] mt-1 text-[#D4DCE8]">{item.interval}</div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[12.5px] text-[#A7B4C9] leading-[1.8] min-h-[22px]" aria-live="polite">
                {activeBox.note}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
