# Tasks: Web Phase 3 — Auth & Guest Session (`04-auth-guest-session`)

## 1. Domain Layer (`@aispeaking/domain`)

- [x] 1.1 Add `normalizeDigits` (`۰-۹`, `٠-٩` → `0-9`) and `isValidIranianMobile` (`09XXXXXXXXX`) utilities in `web/packages/domain/src/utils/phoneUtils.ts`, export from `index.ts`, and verify unit tests in `web/packages/domain/src/__tests__/phoneUtils.test.ts` pass.
- [x] 1.2 Extend `AuthRepository` with `sendOtp`, `verifyOtp`, `logout`, `getPendingOtpPhone`, and `setPendingOtpPhone`, add `StageProgressRepository` (`syncGuestProgress`), and implement `SendOtpUseCase`, `VerifyOtpUseCase`, `LogoutUseCase`, and `SyncGuestProgressUseCase` with unit tests verifying OTP validation, session persistence, and guest sync delegation.

## 2. API Client & Storage (`@aispeaking/api`)

- [x] 2.1 Add `SendOtpRequestDto`, `SendOtpResponseDto`, `VerifyOtpRequestDto`, and `AuthResponseDto` to `web/packages/api-client/src/dto/authDto.ts` and add `StorageKeys.PENDING_OTP_PHONE` (`'pending_otp_phone'`).
- [x] 2.2 Extend `AuthApi` (`sendOtp`, `verifyOtp`, `logout`) and `AuthRepositoryImpl` (persisting `token` and `user` on verify, managing `pending_otp_phone`, and clearing session on logout), plus `GuestProgressSyncAdapter` for `StageProgressRepository`, and verify unit tests in `web/packages/api-client/src/__tests__/authRepository.test.ts` pass.

## 3. Design System (`@aispeaking/ui`)

- [x] 3.1 Copy `auth_vector.png` and `dialog_message_vector.png` from `sharedUI/src/commonMain/composeResources/drawable/` to `web/packages/design-system/src/assets/images/` and export `EditIcon`, `RefreshIcon`, `authVectorSrc`, and `dialogMessageVectorSrc` from `@aispeaking/ui`.
- [x] 3.2 Implement `GameTextField` (`>= 16px` input font size, `ltr` isolation, error border) and `GameChip` (accent pill with optional icon) in `web/packages/design-system/src/components/`, export from `index.ts`, and verify component unit tests pass.

## 4. Auth Feature Package (`@aispeaking/feature-auth`)

- [x] 4.1 Scaffold `web/packages/features/auth` (`package.json`, `tsconfig.json`, `vitest.config.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui` and verify workspace resolution (`pnpm --dir web install --offline`).
- [x] 4.2 Implement `LoginContract.ts` (`LoginStep`, `LoginUiState`, `LoginIntent`, `LoginEffect`) and `useLoginController.ts` (digit normalization, `09` validation, 60s countdown timer, `pending_otp_phone` restoration, `SyncGuestProgressUseCase` invocation on login, `SKIP_GUEST_CLICKED`).
- [x] 4.3 Implement `LoginScreen.tsx` matching `LoginScreen.kt` (theme-aware gradient, top-right `AppBackButton` + centered `"ورود به حساب"`, floating `CharacterHeroSection`, `PhoneInputStep`, `OtpInputStep` with 5-digit `OtpDigitBoxes` and `OtpResendSection`) and verify unit tests in `web/packages/features/auth/src/__tests__/LoginScreen.test.tsx` pass (Persian digit normalization, invalid phone error, OTP 5-digit auto-submit, resend countdown, pending phone restore, guest skip).

## 5. Client App Wiring (`@aispeaking/client-app`)

- [x] 5.1 Add `@aispeaking/feature-auth` to `web/apps/client-app/package.json` and wire `sendOtpUseCase`, `verifyOtpUseCase`, `logoutUseCase`, `syncGuestProgressUseCase`, and `authRepository` in `web/apps/client-app/src/di/container.ts`.
- [x] 5.2 Create lazy-loaded `web/apps/client-app/src/routes/LoginRoute.tsx`, register `/login` in `App.tsx`, and update `SplashRoute.tsx` so `NAVIGATE_TO_LOGIN` navigates to `/login` (`replace: true`).

## 6. Integration & Browser Verification

- [x] 6.1 Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero TypeScript, test, or Vite build errors.
- [x] 6.2 Verify `/login` in Playwright at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes: test Persian digit input, `09152413498` / `87799` OTP login flow, `"ورود به‌عنوان مهمان"` guest flow, RTL/BiDi alignment, and zero `console.error` / `pageerror`.
