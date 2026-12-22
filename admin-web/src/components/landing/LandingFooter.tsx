import React from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CONTACT_INFO, ENAMAD_INFO } from './landingData';
import { Reveal } from './Reveal';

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
    <footer className="bg-[#070A0F] border-t border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Closing Action Row (calm editorial strip, no giant glowing glass box) */}
        <Reveal className="py-12 sm:py-14 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-xl sm:text-3xl font-extrabold text-[#F3F5F8] mb-2 leading-snug">
              آماده‌اید اولین مکالمه با هوش مصنوعی را شروع کنید؟
            </h2>
            <p className="text-[14px] text-[#A7B3C5] leading-relaxed">
              دو مرحله اول داستان لندن بدون پرداخت باز است؛ مستقیم در مرورگر امتحان کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchApp}
            className="w-full md:w-auto shrink-0 px-8 min-h-[50px] btn-primary-landing font-extrabold text-[15px] rounded-xl"
          >
            شروع ۲ مرحله رایگان
          </button>
        </Reveal>

        {/* Footer Content: Brand & Contact | Links | eNamad */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-12 gap-10 items-start border-b border-white/[0.08]">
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
                <span className="block font-inter font-extrabold text-[17px] text-[#F3F5F8]">
                  AISpeaking
                </span>
                <span className="block text-xs text-[#94A3B8]">
                  تمرین مکالمه با هوش مصنوعی
                </span>
              </div>
            </Link>

            <address className="not-italic space-y-2.5 text-[13px] text-[#A7B3C5] leading-relaxed">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  {CONTACT_INFO.addressFa} | کد پستی:{' '}
                  <bdi className="bidi-ltr text-[#DCE3EC] font-medium">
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

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#C7D0DC]">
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
            <h3 className="text-[14px] font-bold text-[#F3F5F8] mb-3">بخش‌های سایت</h3>
            <nav aria-label="لینک‌های فوتر" className="grid grid-cols-2 gap-x-4 text-[13px] text-[#A7B3C5]">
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
            <h3 className="text-[14px] font-bold text-[#F3F5F8]">نماد اعتماد الکترونیکی</h3>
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
        <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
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
