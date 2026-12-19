# Proposal: OTP SMS Zero-Permission Auto-Fill & Verification Bug Fix

## Why

During live testing on an iPhone Safari device (`https://staging.aispeaking.ir/app/login`), two critical authentication issues occurred:

1. **False OTP rejections and rapid 3-attempt lockout**: A user received the SMS from `sms.ir` (template `715365`), yet verification returned `401` three times in quick succession (`19:36:10`, `19:36:25`, `19:36:29`) and immediately locked the mobile number for 5 minutes after only **3** failed attempts. On the client, auto-verify fires whenever `otp.length === 5` without guarding against duplicate submissions of a failed code or clearing/refocusing after rejection; on the server, `AuthService.verifyOtp` only calls `.trim()`, leaving invisible Unicode BiDi/formatting characters (common when copying/autofilling digits on iOS/Android Messages) able to break equality, and Redis OTP buckets use the default binary `Kryo5Codec` instead of `StringCodec`.
2. **Missing zero-permission SMS OTP auto-fill**: The web OTP input only sets `autoComplete="one-time-code"` on the hidden `input-otp` field without invoking the Web OTP API (`navigator.credentials.get({ otp: { transport: ['sms'] } })`). Users on supported mobile browsers (e.g., Chrome Android) do not get automatic one-tap SMS code extraction without SMS permissions.

Additionally, the lockout policy of **3** failed attempts is too strict for real users entering codes on mobile devices; it should be raised to **5 failed attempts** with a **5-minute temporary block**.

## What Changes

- **Backend (`server/`)**:
  - Increase `MAX_FAILED_ATTEMPTS` from `3` to `5` while keeping `BLOCK_DURATION_MINUTES = 5L` and update all Persian error messages accordingly.
  - Switch Redis OTP/auth buckets (`otp:code:*`, `auth:blocked:*`, `auth:cooldown:*`, `auth:token_blacklist:*`) to `StringCodec.INSTANCE` for deterministic UTF-8 string storage and inspection.
  - Sanitize `otpCode` defensively in both `AuthRouting.kt` and `AuthService.kt` by normalizing Persian/Arabic digits (`۰-۹`, `٠-٩`) and stripping all non-digit characters (including invisible BiDi marks `\u200E`, `\u200F`, `\u2066`, `\u2069`, `\u200C`, NBSP, spaces).
  - Log non-sensitive mismatch diagnostics (`storedPresent`, `storedLength`, `inputLength`, `remainingAttempts`) at `WARN` level when OTP verification fails (never logging the raw OTP code).
  - Keep `sms.ir` template `715365` (`OTP_CODE`, `HASH_CODE`) aligned with `AiSpeakingKtor`, and make `SMS_TEMPLATE_ID` and `SMS_HASH_CODE` configurable via environment variables with defaults `715365` and `sEkR5IGvUNM`.
- **Web Client (`web/packages/features/auth/`)**:
  - Add a zero-permission `useWebOtp` hook wrapping `navigator.credentials.get({ otp: { transport: ['sms'] }, signal })` with proper `AbortController` cleanup, active only while on the `ENTER_OTP` step.
  - Keep `autoComplete="one-time-code"` and `inputMode="numeric"` on `AnimatedOtpInput` so iOS Safari QuickType and Android Chrome both populate codes without SMS permissions.
  - Prevent accidental rapid lockout from repeated submissions:
    - Track `lastSubmittedFailedOtp` to prevent auto-verifying the exact same failed code again.
    - On `401` verification failure, clear `otpCode` (resetting the input slots) so the user can re-enter or accept a fresh auto-fill cleanly without accidentally burning attempts.
    - Guard auto-verify inside `useLoginController` (single source of truth) rather than firing duplicate intents directly from `LoginScreen.tsx`.
- **Specs & Tests**:
  - Update `AuthSecurityTest.kt` to verify 5 failed attempts trigger the 5-minute block and test invisible BiDi/Persian character sanitization.
  - Add unit tests in `web/packages/features/auth/src/__tests__/LoginScreen.test.tsx` for Web OTP auto-fill, clearing OTP on failure, and preventing duplicate auto-submit of the same failed code.

## Impact

- Affected spec: `04-auth-guest-session`
- Affected code:
  - `server/src/main/kotlin/ir/speaking/feature/user/service/AuthService.kt`
  - `server/src/main/kotlin/ir/speaking/feature/user/routing/AuthRouting.kt`
  - `server/src/main/kotlin/ir/speaking/core/network/api/SmsApiService.kt`
  - `server/src/test/kotlin/ir/speaking/feature/user/AuthSecurityTest.kt`
  - `web/packages/features/auth/src/useWebOtp.ts` (new)
  - `web/packages/features/auth/src/useLoginController.ts`
  - `web/packages/features/auth/src/LoginScreen.tsx`
  - `web/packages/features/auth/src/AnimatedOtpInput.tsx`
  - `web/packages/features/auth/src/__tests__/LoginScreen.test.tsx`
