# Proposal: Web Landing Page

## Why

The public product landing page (`AppHomePage.tsx` at `/`)—showcasing AISpeakingPlus features, scenarios, Leitner box, pricing, FAQ, and launching the web app at `/app/`—is implemented in `admin-web` and needs an OpenSpec baseline.

## What Changes

- **Public Landing Sections (`AppHomePage.tsx`)**: Renders `LandingNavbar`, `LandingHero`, `LandingStats`, `LandingFeatures`, `LandingLeitner`, `LandingPricing`, `LandingFaq`, and `LandingFooter`.
- **Bundle Isolation & App Launch**: Lazy-loads `/admin/*` routes in `App.tsx` so landing visitors only download the landing bundle, and navigates CTA buttons to `/app/`.

## Capabilities

### New Capabilities
- `19-landing-page`: Public web landing page with product showcase, scenarios, Leitner, pricing, FAQ, and `/app/` launcher.

## Impact

- **Web**: `admin-web/src/App.tsx`, `admin-web/src/pages/AppHomePage.tsx`, `admin-web/src/components/landing/*`
