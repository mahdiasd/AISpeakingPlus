# Proposal: Web Phase 3 — Auth & Guest Session (`04-auth-guest-session`)

## Why
Phases 1 and 2 (`web-phase1-splash`, `web-phase2-intro`) implemented `/splash` and `/intro`, but `SplashRoute` currently redirects unauthenticated users (`NAVIGATE_TO_LOGIN`) to `/main` because `/login` and the `@aispeaking/feature-auth` package do not yet exist in the React web client (`web/`). To complete the authentication and guest entry flow in React matching `LoginScreen.kt` and `openspec/specs/04-auth-guest-session/spec.md`, we need to implement mobile OTP login/registration, guest mode entry, pending OTP phone persistence, and post-login guest progress synchronization.

## What Changes
- **Domain (`@aispeaking/domain`)**:
  - Extend `AuthRepository` with `sendOtp(mobile)`, `verifyOtp(mobile, otpCode)`, `logout()`, `getPendingOtpPhone()`, and `setPendingOtpPhone(phone)`.
  - Add `SendOtpUseCase`, `VerifyOtpUseCase`, `LogoutUseCase`, and `SyncGuestProgressUseCase` (with `StageProgressRepository` interface or guest sync contract so `useLoginController` can invoke `syncGuestProgressUseCase` upon OTP verification).
  - Add `normalizeDigits` and `isValidIranianMobile` helpers in domain so client-side normalization (`۰-۹`, `٠-٩` → ASCII `0-9`, `09XXXXXXXXX` validation) is shared and unit-tested.
- **API Client (`@aispeaking/api`)**:
  - Add `SendOtpRequestDto`, `SendOtpResponseDto`, `VerifyOtpRequestDto`, and `AuthResponseDto` in `dto/authDto.ts`.
  - Extend `AuthApi` with `sendOtp` (`POST /api/v2/auth/otp/send`), `verifyOtp` (`POST /api/v2/auth/otp/verify`), and `logout` (`POST /api/v2/auth/logout`).
  - Extend `StorageKeys` with `PENDING_OTP_PHONE: 'pending_otp_phone'` (and guest progress storage key if needed for sync).
  - Implement `sendOtp`, `verifyOtp`, `logout`, `getPendingOtpPhone`, and `setPendingOtpPhone` in `AuthRepositoryImpl` (persisting JWT `token` and `user` on verify, clearing `pending_otp_phone` on verify/change/skip, and clearing session on logout).
- **Design System (`@aispeaking/ui`)**:
  - Add `GameTextField` (matching `GameTextField.kt`: `16px+` input font size to prevent iOS Safari zoom, `ltr` support, error state `GameTokens.coral`, label and placeholder) and `GameChip` (matching `GameChip.kt`: pill/chip with optional icon and accent color).
  - Add `EditIcon`, `RefreshIcon`, and auth character illustrations (`auth_vector.png`, `dialog_message_vector.png` copied from `sharedUI/src/commonMain/composeResources/drawable/`).
- **Feature Package (`@aispeaking/feature-auth`)**:
  - Create `web/packages/features/auth` with MVI contract (`LoginStep`, `LoginUiState`, `LoginIntent`, `LoginEffect`), `useLoginController` (60s resend countdown timer, pending OTP phone restoration, digit normalization, `SyncGuestProgressUseCase` invocation on login success), and `LoginScreen` (2-step phone & 5-digit OTP segmented boxes matching `LoginScreen.kt` in dark and light themes).
- **Client App (`@aispeaking/client-app`)**:
  - Wire `SendOtpUseCase`, `VerifyOtpUseCase`, `LogoutUseCase`, and `SyncGuestProgressUseCase` into `appContainer` (`di/container.ts`).
  - Add lazy-loaded `LoginRoute` at `/login` in `App.tsx`, and update `SplashRoute` `NAVIGATE_TO_LOGIN` to navigate to `/login` (with `replace: true`).

## Capabilities

### New Capabilities
<!-- None — this change implements an existing specification in the React web client. -->

### Modified Capabilities
- `04-auth-guest-session`: Add React web client implementation requirements for `@aispeaking/feature-auth`, `/login` route, 2-step mobile/OTP UI parity with `LoginScreen.kt`, `pending_otp_phone` persistence, and `SyncGuestProgressUseCase` integration.

## Impact
- **New package**: `web/packages/features/auth` (`@aispeaking/feature-auth`).
- **Updated packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app` (`App.tsx`, `SplashRoute.tsx`, `LoginRoute.tsx`, `di/container.ts`).
- **Spec**: Implements `openspec/specs/04-auth-guest-session/spec.md`.
- **No changes** to Android, Ktor backend, or legacy `webApp/`.
