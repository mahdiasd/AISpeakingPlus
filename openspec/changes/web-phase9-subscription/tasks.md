# Tasks: Web Phase 9 — Subscription Pricing & Payment Result (`15-subscriptions-payments`)

## 1. Backend Alignment (`server/`)

- [x] 1.1 Update `GET /api/v2/subscriptions/payment/callback` and the 100%-promo branch in `POST /api/v2/subscriptions/direct-checkout` inside `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt` so web redirects target `$webappBaseUrl/payment-result?...` (BrowserRouter path) with `status`, `payment_status`, `ref_id`, `plan`, `plan_title`, `error`, and `market` query parameters while preserving OpenAPI 3.0.3 `.describe {}` definitions.
- [x] 1.2 Add/update tests in `server/src/test/kotlin/ir/speaking/feature/subscription/SubscriptionRoutingTest.kt` covering `/plans`, `/validate-promo`, `/direct-checkout` (including 100% promo), and `/payment/callback` redirect URLs; run `./gradlew :server:test --tests "ir.speaking.feature.subscription.*"`.

## 2. Domain Layer (`@aispeaking/domain`)

- [x] 2.1 Extend `web/packages/domain/src/models/subscription.ts` with `SubscriptionPlan`, `ValidatePromoResult`, `DirectCheckoutResult`, `PaymentResultParams`, default fallback plan definitions (`1m` / `3m` / `6m`), active-plan matching helpers, and discount price/monthly-equivalent calculators.
- [x] 2.2 Extend `web/packages/domain/src/repositories/subscriptionRepository.ts` and `web/packages/domain/src/usecases/subscriptionUseCases.ts` with `GetSubscriptionPlansUseCase`, `ValidatePromoCodeUseCase`, and `CreateDirectCheckoutUseCase`; verify unit tests in `@aispeaking/domain` pass.

## 3. API Client (`@aispeaking/api`)

- [x] 3.1 Expand `web/packages/api-client/src/dto/subscriptionDto.ts`, `subscriptionMapper.ts`, and `subscriptionApi.ts` for `GET /api/v2/subscriptions/plans`, `POST /api/v2/subscriptions/validate-promo`, and `POST /api/v2/subscriptions/direct-checkout`.
- [x] 3.2 Implement the expanded methods in `web/packages/api-client/src/repositories/subscriptionRepositoryImpl.ts` and add unit tests verifying request payloads, response mapping, and error handling.

## 4. Design System (`@aispeaking/ui`)

- [x] 4.1 Add `'peach'` (`#FF7A45`) and `'emerald'` (`#22C55E`) tone variants (or equivalent subscription plan tones) to `GlassCard` in `web/packages/design-system/src/components/GlassCard.tsx` and `tokens.css` so the 1M, 3M, and 6M cards render with frosted `GlassCard` surfaces matching `home` and `stage-list`.
- [x] 4.2 Export `CopyIcon` (and any missing icon needed by `ModernPromoRow` / `PaymentResultScreen`) in `web/packages/design-system/src/icons/Icons.tsx` and `src/index.ts`; verify `@aispeaking/ui` typecheck and tests pass.

## 5. Feature Package (`@aispeaking/feature-subscription`)

- [x] 5.1 Scaffold `web/packages/features/subscription` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `src/testSetup.ts`, `src/index.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui` (zero cross-feature imports).
- [x] 5.2 Implement `SubscriptionContract.ts` and `useSubscriptionController.ts` (plan loading with guest-safe status fetch avoiding `401`, plan selection, promo code validation/removal, guest OTP registration sheet flow with progress sync + auto-checkout continuation, and ZarinPal direct checkout).
- [x] 5.3 Implement Compose-parity UI components using frosted `GlassCard` / `GlassPanel` over `NoiseBg` and dynamic colored bottom ambient glow:
  - `ModernSubscriptionHeader` (symmetrical RTL header with `AppBackButton` at top-right)
  - Active subscriber emerald glass banner
  - `ModernPromoRow` (collapsed pill, expanded glass input card, applied discount pill with clear button)
  - `PlanHeroIcon` (4-petal flower emblem with soft radial glow)
  - `ModernPlanCard` (badge, title, subtitle, ornamental divider, strikethrough & final price in Persian digits, monthly equivalent, 4 identical features with zero accent claims, active-plan badge or purchase CTA)
  - Mobile horizontal coverflow/snap carousel with animated pager dots + desktop 3-column responsive grid, both smoothly updating the bottom ambient glow color (`#FF7A45` / `#22C55E` / `#0EA5E9`)
  - `SubscriptionRegisterSheet` for guest OTP checkout
- [x] 5.4 Implement `PaymentResultScreen.tsx` for `/payment-result` with frosted `GlassCard` success (emerald/gold aura, copyable tracking code, plan & gateway info, Home/Profile CTAs) and failure/cancelled states (rose aura, error message, `SupportDialog`, retry/Home CTAs).
- [x] 5.5 Write unit and component tests (`SubscriptionContract.test.ts`, `useSubscriptionController.test.ts`, `SubscriptionScreen.test.tsx`, `PaymentResultScreen.test.tsx`) and verify all pass.

## 6. Client App Wiring (`@aispeaking/client-app`)

- [x] 6.1 Add `@aispeaking/feature-subscription` to `web/apps/client-app/package.json` and wire `GetSubscriptionPlansUseCase`, `ValidatePromoCodeUseCase`, and `CreateDirectCheckoutUseCase` in `src/di/container.ts`.
- [x] 6.2 Create lazy-loaded `SubscriptionRoute.tsx` and `PaymentResultRoute.tsx`, replace `SubscriptionPlaceholderPage` on `/subscription`, register `/payment-result` in `src/App.tsx`, and add `#payment-result` legacy hash redirect normalization.

## 7. Integration & Browser Verification

- [x] 7.1 Run `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors.
- [x] 7.2 Verify `/app/subscription` and `/app/payment-result` in Chrome (Playwright) at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes: guest mode (zero `401`), switching all 3 plans updates bottom ambient glow and frosted `GlassCard` highlight, promo code expand/apply/clear, guest OTP sheet trigger, payment result success & failure states, and zero `console.error` / `pageerror`.

## Workflow follow-up

- Review the generated artifacts (`proposal.md`, `specs/15-subscriptions-payments/spec.md`, `design.md`, `tasks.md`), then start implementation with `openspec-apply-change`.
- Archive the change with `openspec-archive-change` once implementation and verification pass.
