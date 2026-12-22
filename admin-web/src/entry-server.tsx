import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import {
  BRAND_NAME,
  CONTACT_INFO,
  DEFAULT_PLANS,
  LANDING_FAQS,
  LANDING_SEO,
  SITE_URL,
  TERMS_SEO,
} from './components/landing/landingData';

export function render(url: string): string {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>
  );
}

export function getSeoMeta(url: string) {
  const isTerms = url.startsWith('/terms');

  if (isTerms) {
    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: TERMS_SEO.title,
        description: TERMS_SEO.description,
        url: TERMS_SEO.canonical,
        inLanguage: 'fa-IR',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: BRAND_NAME,
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'قوانین و مقررات',
            item: TERMS_SEO.canonical,
          },
        ],
      },
    ];

    return {
      ...TERMS_SEO,
      preloadHero: false,
      jsonLd,
    };
  }

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.png?v=2`,
      email: CONTACT_INFO.email,
      telephone: '+989023125414',
      address: {
        '@type': 'PostalAddress',
        streetAddress:
          'محله سرافرازان، بلوار پیروزی، خیابان پیروزی 18 (شهید حق‌شناس 3)، پلاک 696، طبقه 2، واحد 3',
        addressLocality: 'مشهد',
        addressRegion: 'خراسان رضوی',
        postalCode: CONTACT_INFO.postalCode,
        addressCountry: 'IR',
      },
      sameAs: [
        CONTACT_INFO.instagramHref,
        CONTACT_INFO.telegramHref,
        CONTACT_INFO.whatsappHref,
        CONTACT_INFO.cafeBazaarHref,
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND_NAME,
      alternateName: 'ای‌آی اسپیکینگ',
      url: `${SITE_URL}/`,
      inLanguage: 'fa-IR',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'AISpeaking - مکالمه با هوش مصنوعی',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web, Android',
      inLanguage: ['fa', 'en'],
      description: LANDING_SEO.description,
      url: `${SITE_URL}/`,
      image: LANDING_SEO.ogImage,
      offers: DEFAULT_PLANS.map((plan) => ({
        '@type': 'Offer',
        name: plan.titleFa,
        price: String(plan.priceTomans * 10),
        priceCurrency: 'IRR',
        url: `${SITE_URL}/#pricing`,
        availability: 'https://schema.org/InStock',
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: LANDING_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  ];

  return {
    ...LANDING_SEO,
    preloadHero: true,
    jsonLd,
  };
}
