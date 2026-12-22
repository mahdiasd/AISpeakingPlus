import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LandingNavbarProps {
  onLaunchApp: () => void;
  isSubPage?: boolean;
}

const SECTION_LINKS = [
  { label: 'امکانات', hash: '#features' },
  { label: 'لایتنر و دیکشنری', hash: '#leitner' },
  { label: 'تعرفه‌ها', hash: '#pricing' },
  { label: 'سؤال‌های رایج', hash: '#faq' },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  onLaunchApp,
  isSubPage = false,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const hrefFor = (hash: string) => (isSubPage ? `/${hash}` : hash);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
        isScrolled || isSubPage
          ? 'bg-[#0B0F17]/80 backdrop-blur-2xl border-b border-white/10 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]'
          : 'bg-gradient-to-b from-black/80 via-black/30 to-transparent py-4 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group" aria-label="صفحه اصلی AISpeaking">
          <img
            src="/logo-96.webp"
            width={36}
            height={36}
            alt="لوگوی AISpeaking"
            decoding="async"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-inter font-extrabold text-lg sm:text-xl text-white tracking-tight">
            AISpeaking
          </span>
        </Link>

        {/* Desktop Menu Items */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="منوی اصلی">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.hash}
              href={hrefFor(link.hash)}
              className="text-[14px] font-medium text-white/80 hover:text-white transition-colors duration-200"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/terms/"
            className="text-[14px] font-medium text-white/80 hover:text-white transition-colors duration-200"
          >
            قوانین و مقررات
          </Link>
        </nav>

        {/* Action Button & Hamburger */}
        <div className="flex items-center gap-3">
          <button
            onClick={onLaunchApp}
            className="hidden sm:inline-flex items-center gap-2 apple-btn-primary font-bold text-[13px] sm:text-[14px] px-5 py-2 rounded-full cursor-pointer group"
          >
            <span>ورود و شروع رایگان</span>
            <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          </button>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 text-white/90 hover:text-white rounded-xl bg-white/10 border border-white/15 backdrop-blur-md active:scale-95 transition-transform"
            aria-label="منوی سایت"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="lg:hidden drawer-reveal bg-[#0B0F17]/95 backdrop-blur-3xl border-b border-white/10 px-6 py-5 space-y-4 shadow-2xl">
          <nav className="flex flex-col space-y-1" aria-label="منوی موبایل">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.hash}
                href={hrefFor(link.hash)}
                onClick={() => setMobileMenuOpen(false)}
                className="text-[15px] font-medium text-white/90 hover:text-white py-2.5 border-b border-white/5"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/terms/"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[15px] font-medium text-white/90 hover:text-white py-2.5 border-b border-white/5"
            >
              قوانین و مقررات
            </Link>
          </nav>

          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchApp();
            }}
            className="w-full mt-2 flex items-center justify-center gap-2 apple-btn-primary font-bold text-[15px] py-3 rounded-2xl cursor-pointer"
          >
            <span>ورود به برنامه (۲ مرحله اول رایگان)</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      ) : null}
    </header>
  );
};
