import React from 'react';
import { MapPin, Phone, Mail, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CONTACT_INFO, ENAMAD_INFO } from './landingData';
import { Reveal } from './Reveal';
import { SparkleShimmerButton } from './SparkleShimmerButton';

interface LandingFooterProps {
  onLaunchApp: () => void;
  isSubPage?: boolean;
}

const CURRENT_YEAR = 2026;

export const LandingFooter: React.FC<LandingFooterProps> = ({
  onLaunchApp,
  isSubPage = false,
}) => {
  const hrefFor = (hash: string) => (isSubPage ? `/${hash}` : hash);

  return (
    <footer className="bg-[#05080F] border-t border-white/[0.08] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="ambient-glow-cyan pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full opacity-70"
      />
      <div
        aria-hidden="true"
        className="ambient-glow-indigo pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full opacity-70"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
        {/* Closing Action Row */}
        <Reveal className="py-16 sm:py-20 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mb-3 leading-[1.45]">
              آماده‌اید اولین مکالمه با هوش مصنوعی را شروع کنید؟
            </h2>
            <p className="text-[14.5px] text-[#A7B4C9] leading-[1.9]">
              دو مرحله اول داستان لندن بدون پرداخت باز است؛ مستقیم در مرورگر امتحان کنید.
            </p>
          </div>
          <div className="w-full md:w-auto shrink-0">
            <SparkleShimmerButton onClick={onLaunchApp} variant="primary" fullWidth>
              <Play className="w-4 h-4 fill-current text-[#38CBE8]" aria-hidden="true" />
              <span>شروع ۲ مرحله رایگان</span>
            </SparkleShimmerButton>
          </div>
        </Reveal>

        {/* Footer Content: Brand & Contact | Links | eNamad */}
        <div className="py-14 grid grid-cols-1 md:grid-cols-12 gap-10 items-start border-b border-white/[0.08]">
          {/* Brand & Official Contact */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
              <img
                src="/logo-96.webp"
                width={34}
                height={34}
                alt="لوگوی AISpeaking"
                loading="lazy"
                decoding="async"
                className="w-[34px] h-[34px] object-contain"
              />
              <div>
                <span className="block font-inter font-extrabold text-[17px] text-[#F8FAFC]">
                  AISpeaking
                </span>
                <span className="block text-xs text-[#9AA7BD]">
                  تمرین مکالمه با هوش مصنوعی
                </span>
              </div>
            </Link>

            <address className="not-italic space-y-2.5 text-[13px] text-[#A7B4C9] leading-[1.85]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  {CONTACT_INFO.addressFa} | کد پستی:{' '}
                  <bdi className="bidi-ltr text-[#DCE4F0] font-medium">
                    {CONTACT_INFO.postalCode}
                  </bdi>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={CONTACT_INFO.phoneHref}
                  className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                  <bdi className="bidi-ltr">{CONTACT_INFO.phoneDisplay}</bdi>
                </a>
                <a
                  href={CONTACT_INFO.emailHref}
                  className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#38CBE8] shrink-0" aria-hidden="true" />
                  <bdi className="bidi-ltr">{CONTACT_INFO.email}</bdi>
                </a>
              </div>
            </address>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#D4DCE8]">
              <a
                href={CONTACT_INFO.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[44px] hover:text-[#38CBE8] transition-colors underline underline-offset-4 decoration-white/20 hover:decoration-[#38CBE8]"
              >
                اینستاگرام
              </a>
              <a
                href={CONTACT_INFO.telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[44px] hover:text-[#38CBE8] transition-colors underline underline-offset-4 decoration-white/20 hover:decoration-[#38CBE8]"
              >
                تلگرام پشتیبانی
              </a>
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[44px] hover:text-[#38CBE8] transition-colors underline underline-offset-4 decoration-white/20 hover:decoration-[#38CBE8]"
              >
                واتس‌اپ پشتیبانی
              </a>
            </div>
          </div>

          {/* Site Links */}
          <div className="md:col-span-4">
            <h3 className="text-[14px] font-bold text-[#F8FAFC] mb-3.5">بخش‌های سایت</h3>
            <nav aria-label="لینک‌های فوتر" className="grid grid-cols-2 gap-x-4 text-[13px] text-[#A7B4C9]">
              <a href={hrefFor('#features')} className="inline-flex items-center min-h-[40px] hover:text-white transition-colors">
                امکانات
              </a>
              <a href={hrefFor('#leitner')} className="inline-flex items-center min-h-[40px] hover:text-white transition-colors">
                لایتنر و دیکشنری
              </a>
              <a href={hrefFor('#pricing')} className="inline-flex items-center min-h-[40px] hover:text-white transition-colors">
                تعرفه‌ها
              </a>
              <a href={hrefFor('#faq')} className="inline-flex items-center min-h-[40px] hover:text-white transition-colors">
                پرسش‌های متداول
              </a>
              <Link to="/terms/" className="inline-flex items-center min-h-[40px] hover:text-white transition-colors">
                قوانین و مقررات
              </Link>
              <a
                href={CONTACT_INFO.cafeBazaarHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[40px] hover:text-white transition-colors"
              >
                نسخه اندروید (کافه‌بازار)
              </a>
            </nav>
          </div>

          {/* eNamad Trust Seal */}
          <div className="md:col-span-3 flex flex-col items-start md:items-end gap-2.5">
            <h3 className="text-[14px] font-bold text-[#F8FAFC]">نماد اعتماد الکترونیکی</h3>
            <div className="rounded-xl bg-white p-2 inline-flex items-center justify-center">
              <a
                referrerPolicy="origin"
                target="_blank"
                rel="noopener noreferrer"
                href={ENAMAD_INFO.href}
                aria-label="مشاهده نماد اعتماد الکترونیکی اینماد AISpeaking"
              >
                <img
                  referrerPolicy="origin"
                  src={ENAMAD_INFO.imgSrc}
                  alt="نماد اعتماد الکترونیکی اینماد"
                  width={112}
                  height={112}
                  loading="lazy"
                  {...({ code: ENAMAD_INFO.code } as React.ImgHTMLAttributes<HTMLImageElement>)}
                  className="w-[108px] h-[108px] object-contain block"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9AA7BD]">
          <div>
            &copy; <bdi className="bidi-ltr">{CURRENT_YEAR}</bdi> AISpeaking. تمامی حقوق محفوظ است.
          </div>
          <Link to="/terms/" className="inline-flex items-center min-h-[36px] hover:text-white transition-colors">
            شرایط استفاده و قوانین تجارت الکترونیکی
          </Link>
        </div>
      </div>
    </footer>
  );
};
