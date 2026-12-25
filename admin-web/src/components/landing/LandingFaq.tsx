import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CONTACT_INFO, LANDING_FAQS } from './landingData';
import { Reveal } from './Reveal';

export const LandingFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-24 py-20 sm:py-28 max-w-7xl mx-auto px-5 sm:px-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        {/* Sticky Editorial Title Column */}
        <Reveal className="lg:col-span-4 lg:sticky lg:top-28">
          <p className="text-[13px] font-bold text-[#38CBE8] mb-3">پاسخ به سؤال‌ها</p>
          <h2 className="text-[clamp(1.65rem,3.4vw,2.35rem)] font-extrabold text-[#F8FAFC] mb-4 leading-[1.4]">
            پرسش‌های متداول
          </h2>
          <p className="text-[14px] text-[#A7B4C9] leading-[1.9] mb-5">
            اگر سؤال دیگری دارید، مستقیم با پشتیبانی در تماس باشید:
          </p>
          <a
            href={CONTACT_INFO.telegramHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-[#38CBE8] hover:text-white underline underline-offset-8 decoration-[#38CBE8]/40 hover:decoration-white transition-colors"
          >
            پیام به پشتیبانی تلگرام
          </a>
        </Reveal>

        {/* Clean Hairline Accordion List */}
        <Reveal delayMs={60} className="lg:col-span-8 border-t border-white/[0.1] divide-y divide-white/[0.1]">
          {LANDING_FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={faq.q} className="transition-colors">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full py-6 min-h-[60px] flex items-center justify-between text-right gap-5 group"
                >
                  <span
                    className={`text-[15px] sm:text-[16px] font-semibold leading-[1.6] transition-colors ${
                      isOpen ? 'text-[#38CBE8]' : 'text-[#F8FAFC] group-hover:text-[#38CBE8]'
                    }`}
                  >
                    {faq.q}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#38CBE8]' : 'text-[#9AA7BD]'
                    }`}
                  />
                </button>
                <div
                  id={panelId}
                  className="accordion-panel"
                  data-open={isOpen ? 'true' : 'false'}
                >
                  <div className="accordion-inner">
                    <p className="pb-6 text-[14px] text-[#A7B4C9] leading-[1.95] max-w-2xl">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
};
