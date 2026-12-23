# Design: Web Phase 3 — Auth & Guest Session (`04-auth-guest-session`)

## Context
See `proposal.md` for motivation and scope. Currently:
- `@aispeaking/domain` has `AuthRepository` with session/intro methods only (`getToken`, `saveToken`, `clearSession`, `isLoggedIn`, `getCurrentUser`, `saveUser`, `fetchCurrentUserRemote`, `hasSeenIntroVideo`, `setHasSeenIntroVideo`).
- `@aispeaking/api` has `AuthApi` with `getMe()` only.
- `@aispeaking/ui` has `AppBackButton`, `AppLoadingIndicator`, `GameButton`, `GameModal`, `GameText`, `GlassPanel`, but lacks `GameTextField`, `GameChip`, `EditIcon`, `RefreshIcon`, and the character illustrations (`auth_vector.png`, `dialog_message_vector.png`).
- `@aispeaking/client-app` `SplashRoute` currently redirects `NAVIGATE_TO_LOGIN` to `/main` as a temporary Phase 1/2 stub.

## Goals / Non-Goals

**Goals:**
- Full parity with `feature/auth/` (`LoginContract.kt`, `LoginViewModel.kt`, `LoginScreen.kt`) in Clean Architecture + MVI.
- Strict layer boundaries: `@aispeaking/feature-auth` depends only on `@aispeaking/domain` and `@aispeaking/ui`.
- Mobile-native web ergonomics: `16px` input font size (no iOS Safari auto-zoom), `100dvh`, RTL layout with LTR isolation (`dir="ltr"` + `unicode-bidi: isolate`) on phone numbers and OTP digit boxes, `autocomplete="one-time-code"` / `inputMode="numeric"` for SMS autofill on mobile browsers.
- Best-effort `SyncGuestProgressUseCase` hook ready for Phase 5 (`05-journey-map-stages`) local guest progress persistence.

**Non-Goals:**
- Implementing stage progress storage/sync endpoints beyond the `StageProgressRepository.syncGuestProgress()` interface and no-op/stub implementation (until Phase 5 `05-journey-map-stages` implements full stage progress persistence).
- Implementing `Profile` logout UI (though `LogoutUseCase` and `AuthApi.logout()` will be ready in `@aispeaking/domain` and `@aispeaking/api`).

## Decisions

### 1. MVI Contract & Controller (`@aispeaking/feature-auth`)
- **`LoginContract.ts`**:
  - `LoginStep = 'ENTER_PHONE' | 'ENTER_OTP'`
  - `LoginUiState`: `{ step, phoneNumber, otpCode, isLoading, phoneError, otpError, generalError, countdownSeconds, canResendOtp }`
  - `LoginIntent`: `'ON_PHONE_CHANGED' | 'ON_OTP_CHANGED' | 'SEND_OTP_CLICKED' | 'VERIFY_OTP_CLICKED' | 'RESEND_OTP_CLICKED' | 'CHANGE_PHONE_CLICKED' | 'SKIP_GUEST_CLICKED' | 'DISMISS_ERROR'`
  - `LoginEffect`: `'LOGIN_SUCCESS' | 'NAVIGATE_TO_MAIN'`
- **`useLoginController.ts`**:
  - On mount, checks `authRepository.getPendingOtpPhone()` (via `GetPendingOtpPhoneUseCase` or `AuthRepository` passed into controller) to restore `ENTER_OTP` if a pending phone exists.
  - Uses `normalizeDigits` (`۰-۹`, `٠-٩` → `0-9`, strip non-digits, max 11 chars for phone, max 5 chars for OTP).
  - Cooldown calculation matches `LoginViewModel.kt`: `Math.max(30, Math.min(expiresInSeconds, 60))` with a `window.setInterval` 1-second timer cleaned up on unmount or step change.
  - On `VERIFY_OTP_CLICKED`: calls `verifyOtpUseCase.execute(phone, otp)`, clears `pending_otp_phone`, invokes `syncGuestProgressUseCase.execute()` inside `try/catch` (never blocking login if guest sync fails), and emits `LOGIN_SUCCESS` + `NAVIGATE_TO_MAIN`.

### 2. API & Storage Contracts (`@aispeaking/api`)
- **DTOs (`dto/authDto.ts`)**:
  - `SendOtpRequestDto`: `{ mobile: string }`
  - `SendOtpResponseDto`: `{ expiresInSeconds: number }` (matching server `SendOtpResponse`)
  - `VerifyOtpRequestDto`: `{ mobile: string; otpCode: string }`
  - `AuthResponseDto`: `{ token: string; user: UserProfileDto }`
- **`AuthApi`**:
  - `sendOtp(body)`: `POST /api/v2/auth/otp/send`
  - `verifyOtp(body)`: `POST /api/v2/auth/otp/verify`
  - `logout()`: `POST /api/v2/auth/logout`
- **`StorageKeys`**:
  - Add `PENDING_OTP_PHONE: 'pending_otp_phone'`.

### 3. Design System Additions (`@aispeaking/ui`)
- **`GameTextField`**:
  - Styled to match `GameTextField.kt` (`GlassPanel`-like rounded `16px` surface, `1.5px` border, `GameTokens.coral` on error, `GameTokens.blue` on focus).
  - Input font-size `>= 16px` (`16px` or `17px`) to prevent iOS Safari zoom on focus.
  - `ltr` prop sets `dir="ltr"` and `unicode-bidi: isolate`.
- **`GameChip`**:
  - Pill button (`border-radius: 9999px`) with optional leading icon and accent color (`sky` / `blue` / `gold`), used for `"ویرایش شماره"` and `"ارسال دوباره کد"`.
- **OTP 5-Digit Segmented Boxes (`OtpDigitBoxes`)**:
  - Single hidden/accessible `<input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={5} />` paired with 5 visual `50x60px` rounded-`16px` boxes in `dir="ltr"` so mobile SMS autofill and keyboard backspace work seamlessly across iOS/Android/Desktop browsers.
  - Auto-triggers `onVerifyOtp` when the 5th digit is entered (matching `LoginScreen.kt` `if (digits.length == boxCount) onDone()`).
- **Assets**:
  - Copy `auth_vector.png` and `dialog_message_vector.png` from `sharedUI/src/commonMain/composeResources/drawable/` to `web/packages/design-system/src/assets/images/` and export URLs from `@aispeaking/ui`.

### 4. Routing & DI (`@aispeaking/client-app`)
- Update `SplashRoute.tsx`: `NAVIGATE_TO_LOGIN` → `navigate('/login', { replace: true })`.
- Add `LoginRoute.tsx` (lazy-loaded at `/login` in `App.tsx`).
- Top-right `AppBackButton` in `LoginScreen`: when `step === 'ENTER_OTP'`, dispatches `CHANGE_PHONE_CLICKED`; when `step === 'ENTER_PHONE'`, calls `onNavigateBack` (`navigate(-1)` or fallback `/main`).

## Risks / Trade-offs
- **Auto-submit on 5th OTP digit vs double submission**: Entering the 5th digit triggers `VERIFY_OTP_CLICKED` while `isLoading` immediately guards against duplicate calls. → Guard `verifyOtp` with `isLoadingRef` so rapid keypresses or clicks cannot fire two concurrent `POST /api/v2/auth/otp/verify` requests.
- **Guest progress sync before Phase 5**: `StageProgressRepository` is not yet implemented for stages in `web/`. → Define `StageProgressRepository` interface + `SyncGuestProgressUseCase` in `@aispeaking/domain` and provide a clean `GuestProgressSyncAdapter` in `@aispeaking/api` (returning `okResult([])` when no local guest progress exists yet) so Phase 3 is decoupled and Phase 5 can plug in seamlessly.
