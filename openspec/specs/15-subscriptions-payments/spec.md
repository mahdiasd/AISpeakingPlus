# 15-subscriptions-payments Specification

## Purpose
Manages subscription plans, promo code and dynamic discount validation, ZarinPal web checkout with deep-link callbacks, in-app market purchase verification, and subscription-gated stage access.

## Requirements

### Requirement: Subscription Plans and Promo Code Validation
The server SHALL expose available plans on `GET /api/v2/subscriptions/plans` and validate promo codes (computing `finalPriceTomans`, `discountAmountTomans`, `bonusDays`, and optional `dynamicDiscountToken`) on `POST /api/v2/subscriptions/validate-promo`.

#### Scenario: Applying a valid promo code to a plan
- **WHEN** a client posts a valid `promoCode` and `planId` to `/api/v2/subscriptions/validate-promo`
- **THEN** the server returns `ValidatePromoResponseDto` with the discounted final price and bonus days

### Requirement: ZarinPal Checkout and Market IAP Verification
The server SHALL initiate ZarinPal transactions on `POST /api/v2/subscriptions/direct-checkout`, verify gateway callbacks on `GET /api/v2/subscriptions/payment/callback` (redirecting to `PaymentResultRoute`), and verify market purchases on `POST /api/v2/subscriptions/verify-market-purchase`.

#### Scenario: Completing a ZarinPal payment callback
- **WHEN** ZarinPal redirects back to `/api/v2/subscriptions/payment/callback` with valid authority and status
- **THEN** the server verifies the payment, activates the subscription, and redirects to the app payment-result route

### Requirement: Server-Side Subscription Gating
The server SHALL enforce active subscription status via `SubscriptionGate` (`requireSubscription` / `enforceStageAccess`), returning `401` for unauthenticated users on protected stages, `402 PaymentRequired` when no active subscription exists, and `403` for suspended accounts.

#### Scenario: Accessing a paid stage without an active subscription
- **WHEN** a non-subscriber requests a subscription-gated stage
- **THEN** the server responds with `402 PaymentRequired` and error code `SUBSCRIPTION_REQUIRED`
