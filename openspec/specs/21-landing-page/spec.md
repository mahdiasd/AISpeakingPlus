# 21-landing-page Specification

## Purpose
Presents the public AISpeaking landing page at `/` and legal terms page at `/terms/`, optimized for the Persian SEO keyword «مکالمه با هوش مصنوعی», fast loading, and launching the client web app at `/app/`.

## Requirements

### Requirement: Public Landing Page Sections and App Launch
The web app SHALL render prerendered `AppHomePage` at `/` containing `LandingNavbar`, `LandingHero`, `LandingStats`, `LandingFeatures`, `LandingLeitner`, `LandingPricing`, `LandingFaq`, and `LandingFooter`, navigating users to `/app/` on launch CTAs while lazy-loading `/admin/*` routes and admin providers separately without exposing an admin login link in the public footer.

#### Scenario: Launching the web application from the landing page
- **WHEN** a visitor clicks any launch CTA in `LandingNavbar`, `LandingHero`, `LandingPricing`, or `LandingFooter`
- **THEN** the browser navigates to `/app/` without downloading admin-panel chunks

### Requirement: Legal Terms Page and Trust Signals
The web app SHALL serve a prerendered `/terms/` page styled with the landing page design, aligned with the 30/90/180-day plans, 2 free starter stages, and Iran Electronic Commerce Law (Articles 33, 37, 38), and SHALL display the official eNamad seal, postal address, postal code, support phone, email, Telegram, and WhatsApp links in the footer.

### Requirement: SEO, Motion, and Caching Performance
The landing page and `/terms/` SHALL include build-time SSR prerendered HTML, canonical URLs, Open Graph/Twitter metadata, JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`, `WebPage`, `BreadcrumbList`), `robots.txt`, `sitemap.xml`, compositor-only 60fps animations respecting `prefers-reduced-motion`, lightweight WebP logo and hero posters with deferred video loading, and cacheable `/api/v2/subscriptions/plans` (`ETag` + `Cache-Control`).
