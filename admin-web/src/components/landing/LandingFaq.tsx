import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { LANDING_FAQS } from './landingData';
import { Reveal } from './Reveal';

export const LandingFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-24 py-20 sm:py-24 max-w-4xl mx-auto px-5 sm:px-8 [content-visibility:auto] [contain-intrinsic-size:620px]"
    >
      <Reveal className="text-center mb-14">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full apple-pill text-indigo-300 text-xs font-semibold mb-3">
          <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
          <span>سؤال‌های پرتکرار</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-3">
          پرسش‌های متداول
        </h2>
        <p className="text-slate-400 text-sm">
          اگر قبل از شروع سؤالی در ذهنتان هست، احتمالاً جوابش همین‌جاست.
        </p>
      </Reveal>

      <div className="space-y-3">
        {LANDING_FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          return (
            <Reveal
              key={faq.q}
              delayMs={idx * 40}
              className="rounded-2xl apple-glass overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full px-5 py-4 flex items-center justify-between text-right gap-4 cursor-pointer hover:bg-white/[0.03] transition-colors"
              >
                <span className="text-sm sm:text-base font-semibold text-white">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-cyan-400' : ''
                  }`}
                />
              </button>
              <div id={panelId} className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                <div className="accordion-inner">
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-3">
                    {faq.a}
                  </div>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
};
