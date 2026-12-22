import React, { useState, useEffect, useRef } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LandingNavbarProps {
  onLaunchApp: () => void;
  isSubPage?: boolean;
}

const SECTION_LINKS = [
  { label: 'امکانات', hash: '#features' },
  { label: 'لایتنر و دیکشنری', hash: '#leitner' },
  { label: 'تعرفه‌ها', hash: '#pricing' },
  { label: 'پرسش‌ها', hash: '#faq' },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  onLaunchApp,
  isSubPage = false,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const hrefFor = (hash: string) => (isSubPage ? `/${hash}` : hash);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-200 ${
        isScrolled || isSubPage
          ? 'header-glass py-2.5'
          : 'bg-gradient-to-b from-[#0A0D12]/80 via-[#0A0D12]/35 to-transparent py-3.5 sm:py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] py-1 shrink-0"
          aria-label="صفحه اصلی AISpeaking"
        >
          <img
            src="/logo-96.webp"
            width={34}
            height={34}
            alt="لوگوی AISpeaking"
            decoding="async"
            className="w-8 h-8 sm:w-[34px] sm:h-[34px] object-contain"
          />
          <span className="font-inter font-extrabold text-[17px] sm:text-lg text-[#F3F5F8] tracking-tight">
            AISpeaking
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="منوی اصلی">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.hash}
              href={hrefFor(link.hash)}
              className="text-[14px] font-medium text-[#C7D0DC] hover:text-white transition-colors duration-150 py-2"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/terms/"
            className="text-[14px] font-medium text-[#C7D0DC] hover:text-white transition-colors duration-150 py-2"
          >
            قوانین و مقررات
          </Link>
        </nav>

        {/* CTA + Mobile Menu Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLaunchApp}
            className="hidden sm:inline-flex items-center justify-center btn-primary-landing font-bold text-[13px] px-5 min-h-[44px] rounded-xl"
          >
            ورود به برنامه
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[44px] text-[#F3F5F8] hover:text-white rounded-xl bg-[#11161F]/90 border border-white/15 active:scale-[0.98] transition-transform"
            aria-label={mobileMenuOpen ? 'بستن منوی سایت' : 'باز کردن منوی سایت'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
            <span className="text-xs font-semibold">منو</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden drawer-reveal bg-[#0E131B] border-t border-white/10 border-b border-b-white/10 px-5 py-4 shadow-2xl"
        >
          <nav className="flex flex-col divide-y divide-white/[0.07]" aria-label="منوی موبایل">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.hash}
                href={hrefFor(link.hash)}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center min-h-[48px] text-[15px] font-medium text-[#E5EBF2] hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/terms/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center min-h-[48px] text-[15px] font-medium text-[#E5EBF2] hover:text-white"
            >
              قوانین و مقررات
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchApp();
            }}
            className="w-full mt-4 flex items-center justify-center btn-primary-landing font-bold text-[15px] min-h-[48px] rounded-xl"
          >
            شروع ۲ مرحله رایگان
          </button>
        </div>
      ) : null}
    </header>
  );
};
