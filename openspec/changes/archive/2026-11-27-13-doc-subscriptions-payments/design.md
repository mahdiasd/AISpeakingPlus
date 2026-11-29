# Design: Subscriptions, Promo Codes & Payments

## Server (`feature/subscription`)
- `subscriptionRouting` exposes public/optional-auth endpoints (`/plans`, `/validate-promo`, `/promo/validate`, `/payment/callback`) and authenticated endpoints (`/status`, `/subscribe`, `/verify-market-purchase`, `/direct-checkout`).
- `ZarinPalService` handles direct web checkout and callback verification; `MarketVerificationService` validates market purchase tokens; `DynamicDiscountService` issues/validates dynamic discount tokens.
- `SubscriptionGate` provides `requireSubscription` route interceptor and `enforceStageAccess` helper.
