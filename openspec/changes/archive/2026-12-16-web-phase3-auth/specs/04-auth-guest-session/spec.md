# Delta Spec: 04-auth-guest-session (Web Phase 3 Implementation)

## ADDED Requirements

### Requirement: React Auth Feature Package and Two-Step Mobile OTP Flow
The React web client SHALL implement `@aispeaking/feature-auth` at `/login` matching `LoginScreen.kt` and `openspec/specs/04-auth-guest-session/spec.md`, providing a two-step mobile OTP flow (`ENTER_PHONE` and `ENTER_OTP`) with Persian/Arabic digit normalization (`۰-۹`, `٠-٩` → ASCII `0-9`), `09XXXXXXXXX` 11-digit validation, a 60-second resend cooldown timer, and theme-aware Apple Liquid Glass UI.

#### Scenario: Entering phone number with Persian digits and requesting OTP
- **WHEN** a user enters an 11-digit Iranian mobile number using Persian numerals (`۰۹۱۲۳۴۵۶۷۸۹`) on `/login` and submits `"ارسال کد تایید"`
- **THEN** the client normalizes the digits to `"09123456789"`, calls `POST /api/v2/auth/otp/send`, persists `pending_otp_phone`, transitions to the `ENTER_OTP` step, and starts a countdown timer (clamped to `[30, 60]` seconds)

#### Scenario: Invalid mobile number validation before network request
- **WHEN** a user submits a phone number that is not 11 digits starting with `09`
- **THEN** the client displays `"شماره موبایل باید ۱۱ رقمی و معتبر باشه (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)"` inline without issuing an API request

#### Scenario: Verifying 5-digit OTP and synchronizing guest progress
- **WHEN** a user enters the 5-digit OTP code (including `09152413498` / `87799`) and submits `"تایید و ورود"` (or auto-submits on the 5th digit)
- **THEN** the client calls `POST /api/v2/auth/otp/verify`, stores the returned JWT `token` and `user`, clears `pending_otp_phone`, invokes `SyncGuestProgressUseCase` (best-effort), and navigates to `/main`

#### Scenario: Resuming pending OTP phone after page reload
- **WHEN** `/login` initializes while `pending_otp_phone` is stored in browser storage
- **THEN** the controller restores `step = ENTER_OTP` with the stored phone number and `canResendOtp = true`

#### Scenario: Changing phone number or navigating back from OTP step
- **WHEN** the user clicks `"ویرایش شماره"` or the top-right `AppBackButton` during `ENTER_OTP`
- **THEN** the client cancels the countdown timer, clears `pending_otp_phone`, resets `otpCode`, and returns to `ENTER_PHONE`

### Requirement: React Guest Mode Entry and Splash Routing Integration
The React web client SHALL allow unauthenticated users to enter `/main` as guests via `"ورود به‌عنوان مهمان"` (`SKIP_GUEST`) on `/login`, and `SplashRoute` SHALL route unauthenticated users (`NAVIGATE_TO_LOGIN`) to `/login`.

#### Scenario: Skipping login as a guest
- **WHEN** a user clicks `"ورود به‌عنوان مهمان"` on `/login`
- **THEN** the client clears `pending_otp_phone` and navigates to `/main` (`replace: true`) without requiring authentication

#### Scenario: Unauthenticated user redirected from Splash to Login
- **WHEN** `SplashRoute` receives `NAVIGATE_TO_LOGIN`
- **THEN** the router navigates to `/login` (`replace: true`) instead of `/main`
