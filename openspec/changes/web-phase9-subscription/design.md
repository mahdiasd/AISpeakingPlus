# Design: Web Phase 9 — Subscription Pricing & Payment Result (`15-subscriptions-payments`)

## Context
See [proposal.md](./proposal.md) for motivation.
On KMP Compose (`feature/subscription/`), `SubscriptionScreen`, `ModernPlanCard`, `ModernPromoRow`, `ModernSubscriptionHeader`, `PlanHeroIcon`, and `PaymentResultScreen` define the complete 3-plan pricing flow and ZarinPal checkout UX. On Ktor (`server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt`), `/plans`, `/validate-promo`, `/status`, `/direct-checkout`, and `/payment/callback` already exist, except `/payment/callback` and 100%-promo `/direct-checkout` redirect to legacy hash URLs (`$webappBaseUrl/#payment-result?...` and `/#subscription?...`) instead of `BrowserRouter` paths (`/app/payment-result?...`). On React Web (`web/`), `@aispeaking/domain` and `@aispeaking/api` currently only implement `getSubscriptionStatus()`, and `/subscription` points to a placeholder.

## Goals / Non-Goals

**Goals:**
- Deliver full feature parity with Compose `SubscriptionScreen` and `PaymentResultScreen` in `@aispeaking/feature-subscription`.
- Keep the exact Compose visual hierarchy (3 cards: 1M `#FF7A45`, 3M `#22C55E`, 6M `#0EA5E9`; `PlanHeroIcon`; ornamental divider; strikethrough discount + monthly equivalent; 4 identical features with zero accent/لهجه claims; collapsible `ModernPromoRow`; dynamic bottom ambient glow synced to the selected plan), while rendering cards and panels with the web frosted `GlassCard` / `GlassPanel` system over `NoiseBg` (matching `home` and `stage-list`).
- Align Ktor `/payment/callback` and free-promo `/direct-checkout` redirects with `BrowserRouter` (`/payment-result?...`) and update `SubscriptionRoutingTest.kt`.
- Support mobile 3D-like snap coverflow slider with pager dots and responsive 3-column desktop grid, both driving the dynamic colored bottom ambient glow.
- Prevent unauthenticated `401` calls on guest page load and handle guest OTP registration seamlessly in-place before checkout.

**Non-Goals:**
- Implementing Cafe Bazaar or Myket in-app billing on web (web uses `DIRECT_WEB` / ZarinPal only).
- Modifying Android/KMP Compose UI (`feature/subscription`).
- Importing components across feature packages (e.g., importing `RegisterBottomSheet` from `@aispeaking/feature-home`).

## Decisions

### 1. Server Redirect Alignment (`subscriptionRouting.kt`)
- **Decision**: Update `GET /api/v2/subscriptions/payment/callback` and the 100%-discount branch in `POST /api/v2/subscriptions/direct-checkout` to redirect to `$webappBaseUrl/payment-result?...` (removing the `#` hash prefix) and include `plan_title` alongside `status`, `payment_status`, `ref_id`, `plan`, `error`, and `market`. Also add a lightweight hash-to-path normalizer in React `App.tsx` (or `SplashRoute`) if `#payment-result?...` ever arrives from cached links.
- **Rationale**: `client-app` uses `BrowserRouter` (`basename="/app"`). Hash redirects bypass `BrowserRouter` route matching and land on `/`. Path redirects work cleanly with Nginx `try_files` and `BrowserRouter`.
- **Alternatives considered**: Switching `client-app` to `HashRouter` (rejected—breaks clean URLs across the rest of the app) or only handling `#payment-result` on the client (rejected—leaving `#` redirects on the server causes an extra splash flash).

### 2. Frosted Glass Card Styling vs. Opaque Compose Backgrounds
- **Decision**: Render `ModernPlanCard` using `@aispeaking/ui`'s `GlassCard` (translucent surface, `backdrop-filter: blur`, top specular hairline, tone-specific accent border and subtle inner glow) over `NoiseBg`, and render the dynamic bottom ambient glow (`linear-gradient(to top, rgba(accent, ...), transparent)`) as a fixed/absolute backdrop layer that smoothly transitions color (`400ms`) when the selected plan changes.
- **Rationale**: Explicitly aligns with `home` (`/home`) and `stage-list` (`/stages`) while preserving the Compose pricing page's signature colored bottom ambient glow and card layout.
- **Alternatives considered**: Porting Compose's opaque card backgrounds (`#1E2638` / `#FFFFFF` at 96–98% opacity) directly—rejected per user direction to use frosted glass cards like `home` and `stage-list`.

### 3. Tone Support in `@aispeaking/ui` `GlassCard`
- **Decision**: Extend `GlassCardTone` in `@aispeaking/ui` (or add `'peach'` / `'emerald'` tones alongside `'blue' | 'gold' | 'violet' | 'ruby' | 'sky' | 'slate'`) so 1-Month (`#FF7A45`), 3-Month (`#22C55E`), and 6-Month (`#0EA5E9` -> `'sky'`) cards share the exact `GlassCard` CSS architecture and light/dark contrast tokens without per-feature CSS duplication.
- **Rationale**: Keeps design tokens centralized in `@aispeaking/ui` (`tokens.css` / `GlassCard.css`) and guarantees consistent dark/light readability.

### 4. Mobile Coverflow Slider + Desktop 3-Column Grid
- **Decision**:
  - On `< 768px` (mobile), use a CSS `scroll-snap-type: x mandatory` RTL horizontal carousel with side-card peek padding (`padding-inline: 44px` / `gap: 12px`), `IntersectionObserver` / scroll-snap active-index tracking, scale/opacity emphasis on the centered card, and animated pill dots below.
  - On `>= 768px` (tablet/desktop), render a 3-column CSS Grid (`max-width: 1080px`) with the 3-month plan centered/default-selected, clicking any card selects it (`selectedPlanId`) and shifts the bottom ambient glow + elevated border/tilt to that card.
- **Rationale**: Avoids heavy third-party carousel libraries (keeps bundle slim and 60fps native scroll) while matching Compose's `HorizontalPager` coverflow feel on mobile and `stage-list`'s 3-column grid on desktop.

### 5. Isolated Guest OTP Sheet Without Cross-Feature Imports
- **Decision**: Build `SubscriptionRegisterSheet` inside `@aispeaking/feature-subscription` using `@aispeaking/ui`'s `GameSheet`, `GameTextField`, `GameButton`, and `@aispeaking/domain`'s `SendOtpUseCase`, `VerifyOtpUseCase`, `SyncGuestProgressUseCase`, and `CheckSubscriptionStatusUseCase`.
- **Rationale**: Strictly enforces the `AGENTS.md` rule forbidding imports between `@aispeaking/feature-*` packages.

### 6. Promo Code Behavior & State Reset
- **Decision**: Clearing the promo code (`×` button on the applied pill) resets `promoCodeInput`, `appliedDiscountPercent = 0`, `promoBonusDays = 0`, `dynamicDiscountToken = null`, and `promoFeedbackMessage = null` locally without making an empty `validate-promo` failure request. Changing `selectedPlanId` re-computes `finalPriceTomans` via `calculateFinalPrice` (or re-validates if a promo code is currently applied so plan-specific promo rules stay accurate).
- **Rationale**: Improves upon Compose's empty-apply click behavior by avoiding unnecessary 400 error toasts when removing a promo code, while preserving identical UI states.

## Risks / Trade-offs
- **ZarinPal External Redirect Loses In-Memory React State** → Mitigation: All post-payment state is carried in URL query parameters (`status`, `ref_id`, `plan`, `plan_title`, `order_id`, `error`, `market`) by the server's `/payment/callback` redirect, and `PaymentResultScreen` reads `useSearchParams()` cleanly even on a fresh browser tab/reload.
- **Guest `401` Console Noise** → Mitigation: Check `authRepository.getToken()` before calling `GET /api/v2/subscriptions/status` on mount, matching `GetCurrentAccessTierUseCase` and Compose `SubscriptionViewModel`.
- **Backdrop Blur Performance on Mobile** → Mitigation: Limit `backdrop-filter` to the 3 visible plan cards + header/promo pill, animate only `transform` and `opacity` (and gradient container opacity/color transition), and respect `prefers-reduced-motion`.
