import React, { useCallback, useEffect } from 'react';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import { LandingHero } from '../components/landing/LandingHero';
import { LandingStats } from '../components/landing/LandingStats';
import { LandingFeatures } from '../components/landing/LandingFeatures';
import { LandingLeitner } from '../components/landing/LandingLeitner';
import { LandingPricing } from '../components/landing/LandingPricing';
import { LandingInstagram } from '../components/landing/LandingInstagram';
import { LandingFaq } from '../components/landing/LandingFaq';
import { LandingFooter } from '../components/landing/LandingFooter';
import { LANDING_SEO } from '../components/landing/landingData';

export const AppHomePage: React.FC = () => {
  useEffect(() => {
    document.title = LANDING_SEO.title;
  }, []);

  const handleLaunchApp = useCallback(() => {
    window.location.href = '/app/';
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0D12] text-[#F3F5F8] flex flex-col selection:bg-[#22B8D8]/30 selection:text-white relative [overflow-x:clip] font-sans">
      <a href="#main-content" className="skip-link">
        پرش به محتوای اصلی
      </a>
      <LandingNavbar onLaunchApp={handleLaunchApp} />
      <main id="main-content" className="flex-1">
        <LandingHero onLaunchApp={handleLaunchApp} />
        <LandingStats />
        <LandingFeatures />
        <LandingLeitner />
        <LandingPricing onLaunchApp={handleLaunchApp} />
        <LandingInstagram />
        <LandingFaq />
      </main>
      <LandingFooter onLaunchApp={handleLaunchApp} />
    </div>
  );
};

export default AppHomePage;
