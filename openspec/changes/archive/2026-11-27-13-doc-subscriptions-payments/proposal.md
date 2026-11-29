# Proposal: Subscriptions, Promo Codes & Payments

## Why

Subscription plans, promo code validation and dynamic discounts, ZarinPal web checkout with deep-link callback, Android market IAP verification (CafeBazaar/Myket), and server-side subscription gating are implemented across `feature/subscription` and `server/.../subscription` and need an OpenSpec baseline.

## What Changes

- **Plans & Promo Validation (`GET /api/v2/subscriptions/plans`, `POST /validate-promo`, `/promo/validate`)**: Returns active plans (`SubscriptionPlanItem`) and validates promo codes with percentage/fixed discounts, bonus days, or `dynamicDiscountToken`.
- **Checkout & Verification (`/direct-checkout`, `/payment/callback`, `/verify-market-purchase`, `/subscribe`, `/status`)**: Initiates ZarinPal payments, handles gateway callbacks redirecting to `PaymentResultRoute`, verifies market IAP tokens, and exposes `SubscriptionStatusResponse`.
- **Subscription Gate (`SubscriptionGate.kt`)**: Enforces `requireSubscription` and `enforceStageAccess` (`401` guest auth required, `402` subscription required, `403` suspended).

## Capabilities

### New Capabilities
- `13-subscriptions-payments`: Subscription plans, promo/dynamic discount validation, ZarinPal & market IAP flows, and stage subscription gating.

## Impact

- **Client**: `feature/subscription/`, `navigation/AppDeepLinkManager.kt` (`PaymentResultRoute`)
- **Server**: `server/.../feature/subscription/` (`subscriptionRouting.kt`, `SubscriptionGate.kt`, `ZarinPalService.kt`, `MarketVerificationService.kt`, `DynamicDiscountService.kt`)
