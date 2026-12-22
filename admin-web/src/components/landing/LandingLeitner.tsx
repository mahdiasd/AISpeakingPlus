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
  { box: '۱', interval: '۱ روز', note: 'مرور اول: فردای روزی که کلمه را ذخیره کردید.' },
  { box: '۲', interval: '۳ روز', note: 'اگر درست به خاطر آوردید، ۳ روز بعد دوباره می‌بینید.' },
  { box: '۳', interval: '۷ روز', note: 'یادآوری هفتگی برای تثبیت در حافظه میان‌مدت.' },
  { box: '۴', interval: '۱۴ روز', note: 'مرور دوهفته‌ای پیش از انتقال به حافظه بلندمدت.' },
  { box: '۵', interval: '۳۰ روز', note: 'تثبیت بلندمدت؛ کلمه هر ماه یک بار مرور می‌شود.' },
];

export const LandingLeitner: React.FC = () => {
  const [selectedWordId, setSelectedWordId] = useState<string>(DEMO_WORDS[0]!.id);
  const [selectedBoxIdx, setSelectedBoxIdx] = useState<number>(0);

  const activeWord = DEMO_WORDS.find((w) => w.id === selectedWordId) ?? DEMO_WORDS[0]!;
  const activeBox = LEITNER_BOXES[selectedBoxIdx] ?? LEITNER_BOXES[0]!;

  return (
    <section
      id="leitner"
      className="scroll-mt-24 py-16 sm:py-24 bg-[#0D1118] border-y border-white/[0.07]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Text Column */}
        <Reveal className="lg:col-span-5">
          <h2 className="text-[clamp(1.6rem,3.4vw,2.4rem)] font-extrabold text-[#F3F5F8] mb-4 leading-[1.28] text-balance">
            کلمه‌های تازه را همان‌جا یاد بگیرید و{' '}
            <span className="text-[#38CBE8]">فراموش نکنید</span>
          </h2>

          <p className="text-[#A7B3C5] text-[14px] sm:text-[15px] leading-relaxed mb-7">
            وسط گفتگو هر وقت به یک کلمه جدید برخوردید، نیازی به دیکشنری جدا نیست. روی کلمه ضربه بزنید تا معنی‌اش در جمله نمایش داده شود، تلفظش را بشنوید و مستقیم به جعبه لایتنر ۵ خانه‌ای اضافه شود.
          </p>

          <ul className="space-y-3.5 text-[14px] text-[#DCE3EC]">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
              <span>معنی دقیق فارسی در همان جمله، همراه با فونتیک و تلفظ صوتی</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
              <span>مرور زمان‌بندی‌شده در ۵ جعبه (۱، ۳، ۷، ۱۴ و ۳۰ روز) و افزودن دستی کلمه</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
              <span>یادآور روزانه برای کارت‌هایی که وقت مرورشان رسیده است</span>
            </li>
          </ul>
        </Reveal>

        {/* Interactive Showcase (Glass accent surface #2 of 2 per R-10) */}
        <Reveal delayMs={80} className="lg:col-span-7 w-full">
          <div className="demo-glass rounded-2xl p-5 sm:p-7 space-y-5">
            {/* Word Selector Prompt */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-[#C7D0DC]">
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
                        className={`bidi-ltr font-inter text-xs font-semibold px-3 min-h-[36px] rounded-lg border transition-colors ${
                          active
                            ? 'bg-[#22B8D8]/20 text-[#38CBE8] border-[#22B8D8]/60'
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
              <div className="rounded-xl bg-[#0A0D12]/80 border border-white/[0.08] p-4">
                <p className="text-[14px] sm:text-[15px] font-inter text-[#E5EBF2] bidi-ltr text-left leading-relaxed">
                  {activeWord.before}
                  <mark className="px-1.5 py-0.5 rounded bg-[#22B8D8]/20 text-[#38CBE8] font-semibold border border-[#22B8D8]/40">
                    {activeWord.word}
                  </mark>
                  {activeWord.after}
                </p>
              </div>
            </div>

            {/* Live Dictionary Result */}
            <div
              key={activeWord.id}
              className="dict-swap rounded-xl bg-[#0A0D12]/90 border border-white/[0.08] p-4 sm:p-5 space-y-3"
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-left bidi-ltr">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-lg sm:text-xl font-inter font-extrabold text-white">
                      {activeWord.word}
                    </span>
                    <span className="text-[11px] font-sans px-2 py-0.5 rounded-md bg-white/[0.06] text-[#C7D0DC] border border-white/10">
                      {activeWord.partOfSpeech}
                    </span>
                  </div>
                  <div className="text-xs font-inter text-[#94A3B8] mt-1 inline-flex items-center gap-2">
                    <span>{activeWord.ipa}</span>
                    <Volume2 className="w-3.5 h-3.5 text-[#38CBE8]" aria-hidden="true" />
                  </div>
                </div>

                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#0F2922] text-[#6EE7B7] border border-[#34D399]/30 shrink-0">
                  آماده افزودن به لایتنر
                </span>
              </div>

              <div className="pt-3 border-t border-white/[0.08]">
                <div className="text-[15px] font-bold text-[#38CBE8] mb-1">
                  معنی: {activeWord.meaning}
                </div>
                <p className="text-[13px] text-[#C7D0DC] leading-relaxed">
                  {activeWord.exampleFa}
                </p>
              </div>
            </div>

            {/* Interactive 5 Leitner Boxes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-semibold text-[#C7D0DC]">
                  فاصله مرور در ۵ جعبه لایتنر (روی هر جعبه بزنید)
                </span>
                <span className="text-[#38CBE8] font-semibold">
                  جعبه {activeBox.box}: {activeBox.interval}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="جعبه‌های مرور لایتنر">
                {LEITNER_BOXES.map((item, idx) => {
                  const active = idx === selectedBoxIdx;
                  return (
                    <button
                      key={item.box}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedBoxIdx(idx)}
                      className={`min-h-[52px] rounded-xl p-2 text-center border transition-colors ${
                        active
                          ? 'bg-[#22B8D8]/20 border-[#22B8D8]/60 text-white'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#A7B3C5] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">جعبه {item.box}</div>
                      <div className="text-[11px] mt-0.5 text-[#C7D0DC]">{item.interval}</div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[12px] text-[#A7B3C5] min-h-[20px]" aria-live="polite">
                {activeBox.note}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
