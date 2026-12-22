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
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-black relative overflow-x-hidden font-sans">
      <LandingNavbar onLaunchApp={handleLaunchApp} />
      <main className="flex-1">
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
