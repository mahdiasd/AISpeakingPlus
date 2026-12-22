import React from 'react';
import { Play, MapPin, Phone, Mail, Send, MessageCircle } from 'lucide-react';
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
    <footer className="relative bg-[#070A10] border-t border-slate-800/80 pt-16 pb-12 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Final CTA Box */}
        <Reveal className="relative rounded-3xl p-8 sm:p-12 mb-16 overflow-hidden apple-glass text-center shadow-2xl">
          <div className="ambient-float absolute -top-24 -right-24 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="ambient-float-alt absolute -bottom-24 -left-24 w-60 h-60 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

          <h3 className="text-2xl sm:text-4xl font-extrabold text-white mb-4">
            آماده‌اید اولین مکالمه با هوش مصنوعی را شروع کنید؟
          </h3>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto mb-8 leading-relaxed">
            روزی چند دقیقه تمرین در مسیر داستانی لندن، کم‌کم ترس از حرف زدن را می‌ریزد و جمله‌سازی را برایتان عادی می‌کند.
          </p>

          <button
            onClick={onLaunchApp}
            className="apple-btn-primary px-9 py-4 font-extrabold text-base rounded-full inline-flex items-center gap-2.5 cursor-pointer shadow-xl"
          >
            <Play className="w-4 h-4 fill-black text-black" />
            <span>شروع رایگان (مرحله ۱ و ۲)</span>
          </button>
        </Reveal>

        {/* Main Footer Grid: Brand + Links + eNamad */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10 items-start">
          {/* Brand & Contact */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src="/logo-96.webp"
                width={36}
                height={36}
                alt="لوگوی AISpeaking"
                loading="lazy"
                decoding="async"
                className="w-9 h-9 rounded-xl object-contain shadow-sm"
              />
              <div>
                <span className="font-inter font-extrabold text-lg text-white">AISpeaking</span>
                <p className="text-[11px] text-slate-400">مکالمه با هوش مصنوعی برای تقویت اسپیکینگ انگلیسی</p>
              </div>
            </Link>

            <address className="not-italic space-y-2.5 text-xs text-slate-400 leading-relaxed">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  {CONTACT_INFO.addressFa}
                  {' '}| کد پستی:{' '}
                  <bdi className="bidi-ltr text-slate-300 font-medium">{CONTACT_INFO.postalCode}</bdi>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={CONTACT_INFO.phoneHref}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <bdi className="bidi-ltr">{CONTACT_INFO.phoneDisplay}</bdi>
                </a>
                <a
                  href={CONTACT_INFO.emailHref}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <bdi className="bidi-ltr">{CONTACT_INFO.email}</bdi>
                </a>
              </div>
            </address>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={CONTACT_INFO.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 hover:text-white hover:border-pink-400/40 transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5 text-pink-400"
                  aria-hidden="true"
                >
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
                </svg>
                <span>اینستاگرام</span>
              </a>
              <a
                href={CONTACT_INFO.telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 hover:text-white hover:border-sky-400/40 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-sky-400" />
                <span>تلگرام پشتیبانی</span>
              </a>
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 hover:text-white hover:border-emerald-400/40 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>واتس‌اپ پشتیبانی</span>
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-4 flex flex-col gap-3 text-xs sm:text-sm text-slate-400">
            <h4 className="text-sm font-bold text-white mb-1">دسترسی سریع</h4>
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
              <a href={hrefFor('#features')} className="hover:text-white transition-colors">
                امکانات
              </a>
              <a href={hrefFor('#leitner')} className="hover:text-white transition-colors">
                لایتنر و دیکشنری
              </a>
              <a href={hrefFor('#pricing')} className="hover:text-white transition-colors">
                تعرفه‌ها
              </a>
              <a href={hrefFor('#faq')} className="hover:text-white transition-colors">
                سؤال‌های رایج
              </a>
              <Link to="/terms/" className="hover:text-white transition-colors">
                قوانین و مقررات
              </Link>
              <a
                href={CONTACT_INFO.cafeBazaarHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                نسخه اندروید (کافه‌بازار)
              </a>
            </div>
            <button
              onClick={onLaunchApp}
              className="mt-2 self-start text-cyan-400 hover:text-cyan-300 transition-colors font-semibold cursor-pointer"
            >
              ورود به نسخه وب برنامه
            </button>
          </div>

          {/* eNamad Trust Seal */}
          <div className="md:col-span-3 flex flex-col items-start md:items-end gap-2">
            <h4 className="text-sm font-bold text-white mb-1">نماد اعتماد الکترونیکی</h4>
            <div className="rounded-2xl bg-white p-2.5 shadow-lg inline-flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5">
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
                  width={120}
                  height={120}
                  loading="lazy"
                  style={{ cursor: 'pointer' }}
                  {...({ code: ENAMAD_INFO.code } as React.ImgHTMLAttributes<HTMLImageElement>)}
                  className="w-[112px] h-[112px] object-contain block"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            &copy; <bdi className="bidi-ltr">{CURRENT_YEAR}</bdi> AISpeaking &bull; تمامی حقوق محفوظ است.
          </div>
          <Link to="/terms/" className="hover:text-slate-300 transition-colors">
            شرایط استفاده و قوانین تجارت الکترونیکی
          </Link>
        </div>
      </div>
    </footer>
  );
};
