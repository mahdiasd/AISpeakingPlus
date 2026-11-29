# Design: Web Landing Page

## Web (`admin-web`)
- `App.tsx` renders `AppHomePage` eagerly at `/` while lazy-loading all `/admin/*` routes via `React.lazy` and `Suspense`.
- `AppHomePage` composes `LandingNavbar`, `LandingHero`, `LandingStats`, `LandingFeatures`, `LandingLeitner`, `LandingPricing`, `LandingFaq`, and `LandingFooter`, passing `handleLaunchApp` (`window.location.href = '/app/'`).
