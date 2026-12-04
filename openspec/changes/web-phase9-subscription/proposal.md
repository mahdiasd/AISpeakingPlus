# Proposal: Web Phase 9 — Subscription Pricing & Payment Result (`15-subscriptions-payments`)

## Why
The React web client (`web/apps/client-app`) currently renders a placeholder on `/subscription` (`SubscriptionPlaceholderPage`) and lacks a `/payment-result` route, blocking web users from viewing pricing tiers, applying promo codes, registering mid-checkout as guests, or completing ZarinPal payments. Meanwhile, the KMP Compose app (`feature/subscription`) already defines the exact 3-card pricing experience (1-month, 3-month, 6-month plans with dynamic bottom ambient glow), and Ktor (`subscriptionRouting.kt`) already implements most `/api/v2/subscriptions/*` endpoints—though its ZarinPal callback and 100%-promo redirects still target legacy hash URLs (`/#payment-result`, `/#subscription`) instead of React's `BrowserRouter` paths (`/app/payment-result`).

## What Changes
- **Backend Alignment (`server/` — Ktor `subscriptionRouting.kt`)**:
  - Verify and align `/api/v2/subscriptions/plans`, `/validate-promo`, `/status`, `/direct-checkout`, and `/payment/callback` for the React SPA (`BrowserRouter` with `basename="/app"`).
  - Update ZarinPal `/payment/callback` and 100%-discount `/direct-checkout` redirects to target clean BrowserRouter routes (`$webappBaseUrl/payment-result?...`) with consistent query parameters (`status`, `ref_id`, `plan`, `plan_title`, `order_id`, `error`, `market`), while preserving backward compatibility in tests (`SubscriptionRoutingTest.kt`) and OpenAPI 3.0.3 `.describe {}` metadata.
- **Domain (`@aispeaking/domain`)**:
  - Extend `models/subscription.ts` with `SubscriptionPlan`, `ValidatePromoResult`, `DirectCheckoutResult`, and `PaymentResultInfo`, plus plan-tier helpers and Persian price formatting utilities.
  - Extend `SubscriptionRepository` and add use cases (`GetSubscriptionPlansUseCase`, `ValidatePromoCodeUseCase`, `CreateDirectCheckoutUseCase`).
- **API Client (`@aispeaking/api`)**:
  - Add typed DTOs, mappers, and `SubscriptionApi` methods for `GET /api/v2/subscriptions/plans`, `POST /api/v2/subscriptions/validate-promo`, and `POST /api/v2/subscriptions/direct-checkout`, and implement them in `SubscriptionRepositoryImpl`.
- **Design System (`@aispeaking/ui`)**:
  - Add/export any missing icons needed by Subscription and Payment Result (e.g., `CopyIcon` for tracking codes) and ensure frosted `GlassCard` tone support (including warm orange/peach and emerald/mint accents alongside existing tones).
- **Feature Package (`@aispeaking/feature-subscription`)**:
  - Implement an isolated vertical feature package (MVI: `SubscriptionContract.ts`, `useSubscriptionController.ts`) delivering:
    1. `SubscriptionScreen` (`/subscription`): faithful to Compose `SubscriptionScreen` + `ModernPlanCard` + `ModernPromoRow` + `ModernSubscriptionHeader`, adapted with frosted `GlassCard` / `GlassPanel` cards over `NoiseBg` (matching `home` and `stage-list`) and a dynamic bottom ambient gradient glow matching the active plan's accent color (`#FF7A45` 1M, `#22C55E` 3M, `#0EA5E9` 6M).
    2. In-place guest OTP registration sheet (`RegisterBottomSheet` using `@aispeaking/ui`) triggered when an unauthenticated user clicks purchase, auto-continuing checkout after OTP verification and guest progress sync.
    3. `PaymentResultScreen` (`/payment-result`): frosted glass success and failure/cancelled states with radial aura, copyable tracking code, plan & gateway details, support dialog, and retry/home/profile navigation.
- **Client App (`@aispeaking/client-app`)**:
  - Wire the new subscription use cases in `src/di/container.ts`, add lazy-loaded `SubscriptionRoute.tsx` and `PaymentResultRoute.tsx` in `src/App.tsx`, replace `SubscriptionPlaceholderPage`, and handle legacy `#payment-result` hash redirects gracefully if encountered.

## Capabilities

### New Capabilities
<!-- None — implements and aligns the existing 15-subscriptions-payments specification across Ktor and React web. -->

### Modified Capabilities
- `15-subscriptions-payments`: align Ktor web payment callback redirects with BrowserRouter `/payment-result`, and specify the 3-card `SubscriptionScreen` (`/subscription`), promo code UX, guest OTP checkout gate, and `PaymentResultScreen` (`/payment-result`) on React web using frosted `GlassCard` surfaces matching `home` and `stage-list`.

## Impact
- **Server (`server/`)**: `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt` and `server/src/test/kotlin/ir/speaking/feature/subscription/SubscriptionRoutingTest.kt`.
- **New web package**: `web/packages/features/subscription` (`@aispeaking/feature-subscription`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app`.
- **No changes** to Android/KMP Compose UI (`feature/subscription`) or other feature packages.
