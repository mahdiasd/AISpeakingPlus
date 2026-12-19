# Design: OTP SMS Auto-Fill & Verification Fix

## Root Cause Findings (from live server & nginx logs)

During the `2026-12-19 19:35:36Z` iPhone Safari test on `https://staging.aispeaking.ir/app/login`:
1. `POST /api/v2/auth/otp/send` succeeded (`200`), generated a 5-digit OTP, saved it in Redis (`otp:code:09339026348`, TTL 120s), and `api.sms.ir/v1/send/verify` responded `200`.
2. `POST /api/v2/auth/otp/verify` returned `401` at `19:36:10`, `401` at `19:36:25`, and `429` at `19:36:29`. Even though the key existed in Redis, the comparison failed and **only 3 attempts** triggered a 5-minute block.
3. On the server:
   - `AuthService.MAX_FAILED_ATTEMPTS` was `3` instead of `5`.
   - `AuthService.verifyOtp` only ran `.trim()`, which does not strip invisible Unicode BiDi marks (`\u200E`, `\u200F`, `\u2066`, `\u2069`, `\u200C`, NBSP) or spaces injected by mobile keyboards/clipboard/Messages when copying digits from RTL SMS.
   - Redisson buckets defaulted to `Kryo5Codec`, which stores opaque binary bytes instead of plain UTF-8 strings.
   - Failed OTP attempts logged no diagnostic metadata (presence / lengths / remaining attempts).
4. On the web client:
   - `AnimatedOtpInput.tsx` had `autoComplete="one-time-code"` but no Web OTP API (`navigator.credentials.get({ otp: { transport: ['sms'] } })`) integration.
   - `LoginScreen.tsx` triggered `VERIFY_OTP_CLICKED` directly inside `onCodeChanged` when `otp.length === 5`. When verification failed, `otpCode` stayed filled with the 5 failed digits, making it easy to accidentally re-trigger verification and rapidly burn attempts.

## Backend Changes (`server/`)

1. **`AuthService.kt`**:
   - Change `MAX_FAILED_ATTEMPTS` from `3` to `5`.
   - Keep `BLOCK_DURATION_MINUTES = 5L`.
   - Update all error messages from `۳` to `۵`.
   - Use `StringCodec.INSTANCE` for `otp:code:*`, `auth:blocked:*`, `auth:cooldown:*`, and `auth:token_blacklist:*` buckets.
   - Normalize OTP code inside `verifyOtp` via `AppUtils.normalizeDigits(otpCode).filter { it.isDigit() }`.
   - On mismatch, log `WARN` with `mobile`, `storedPresent`, `storedLength`, `inputLength`, and `attempts/MAX_FAILED_ATTEMPTS` (never log the actual OTP code).
   - Return clear failure behavior in `AuthRouting.kt`.
2. **`AuthRouting.kt`**:
   - In `/otp/verify`, normalize extracted `otpCode` using `AppUtils.normalizeDigits(raw).filter { it.isDigit() }` so invisible BiDi/whitespace chars from any payload source are stripped.
3. **`SmsApiService.kt`**:
   - Keep `templateId = 715365` and parameters `OTP_CODE` + `HASH_CODE` matching `/Users/mahdi/IdeaProjects/AiSpeakingKtor/src/main/kotlin/ir/speaking/core/network/api/SmsApiService.kt`.
   - Read optional overrides from `SMS_TEMPLATE_ID` (default `715365`) and `SMS_HASH_CODE` (default `"sEkR5IGvUNM"`).
   - Note for operations: Android SMS Retriever uses the 11-char app hash `sEkR5IGvUNM` in the SMS template; Chrome Web OTP API additionally recognizes a final line formatted as `@staging.aispeaking.ir #12345` (or `@aispeaking.ir #12345`) once added to an `sms.ir` template.

## Web Client Changes (`web/packages/features/auth/`)

1. **`useWebOtp.ts`** (new):
   - Feature-detects `'OTPCredential' in window && typeof navigator !== 'undefined' && navigator.credentials`.
   - Runs `navigator.credentials.get({ otp: { transport: ['sms'] }, signal: controller.signal } as CredentialRequestOptions)` when `enabled` is `true` (only during `ENTER_OTP` and when `!isLoading`).
   - Normalizes the received `credential.code` with `filterNumericInput(code, length)` and invokes `onOtpReceived(digits)`.
   - Cleans up with `controller.abort()` on step change, unmount, or disable. Silently ignores `AbortError` and unsupported-browser errors.
2. **`useLoginController.ts`**:
   - Centralizes auto-verify when `ON_OTP_CHANGED` produces `filtered.length === 5` and `!isBusyRef.current` and `filtered !== lastFailedOtpRef.current`.
   - Resets `lastFailedOtpRef.current = null` when the user edits the code below 5 digits, changes phone, or requests a new OTP.
   - On `verifyOtp` failure (`!result.ok`), stores `lastFailedOtpRef.current = otp`, clears `otpCode: ''`, sets `otpError`, and increments UX clarity so the user never accidentally resubmits the same wrong code 3–5 times.
   - Wires `useWebOtp` when `uiState.step === 'ENTER_OTP' && !uiState.isLoading`.
3. **`LoginScreen.tsx`**:
   - Removes the duplicate `if (otp.length === 5) VERIFY_OTP_CLICKED` call from `AnimatedOtpInput`'s `onCodeChanged` prop (now owned by `useLoginController`).
4. **`AnimatedOtpInput.tsx`**:
   - Keeps `autoComplete="one-time-code"`, `inputMode="numeric"`, `dir="ltr"`, and `unicodeBidi: 'isolate'`.
   - Adds `data-testid` / clean handling so pasting or OS keyboard auto-fill always normalizes and updates reliably.

## Verification Strategy

- Backend: `./gradlew :server:test --tests "ir.speaking.feature.user.*"` (verifying 5-attempt lockout, 5-minute block message, invisible BiDi/Persian digit normalization, bypass account, cooldown, logout blacklist).
- Web: `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` (verifying Web OTP mock auto-fill, clearing OTP on failure, no duplicate auto-submit, Persian digit normalization, and resend timer).
- Deploy: Commit, push to `develop`, run `./scripts/deploy-develop.sh`.
