# 21-landing-page Specification

## Purpose
Presents the public AISpeakingPlus landing page at `/`, showcasing features, scenarios, Leitner spaced repetition, pricing, and FAQ, and launching the client web app at `/app/`.

## Requirements

### Requirement: Public Landing Page Sections and App Launch
The web app SHALL render `AppHomePage` at `/` containing `LandingNavbar`, `LandingHero`, `LandingStats`, `LandingFeatures`, `LandingLeitner`, `LandingPricing`, `LandingFaq`, and `LandingFooter`, navigating users to `/app/` on launch CTAs while lazy-loading `/admin/*` routes separately.

#### Scenario: Launching the web application from the landing page
- **WHEN** a visitor clicks any launch CTA in `LandingNavbar`, `LandingHero`, `LandingPricing`, or `LandingFooter`
- **THEN** the browser navigates to `/app/` without downloading admin-panel chunks
