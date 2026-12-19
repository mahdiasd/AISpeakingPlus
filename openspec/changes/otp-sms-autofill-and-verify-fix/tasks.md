# Tasks: OTP SMS Auto-Fill & Verification Fix

## 1. OpenSpec Documentation
- [x] Create `openspec/changes/otp-sms-autofill-and-verify-fix/proposal.md`
- [x] Create `openspec/changes/otp-sms-autofill-and-verify-fix/specs/04-auth-guest-session/spec.md`
- [x] Create `openspec/changes/otp-sms-autofill-and-verify-fix/design.md`
- [x] Create `openspec/changes/otp-sms-autofill-and-verify-fix/tasks.md`

## 2. Backend (`server/`)
- [x] Update `AuthService.kt`: set `MAX_FAILED_ATTEMPTS = 5`, update block/attempt messages to `۵`, use `StringCodec.INSTANCE` for OTP/auth Redis keys, sanitize OTP digits defensively, and log non-sensitive mismatch diagnostics.
- [x] Update `AuthRouting.kt`: strip non-digit characters after `AppUtils.normalizeDigits(...)` when extracting `otpCode`.
- [x] Update `SmsApiService.kt`: keep `AiSpeakingKtor` template `715365` (`OTP_CODE`, `HASH_CODE`) and support `SMS_TEMPLATE_ID` / `SMS_HASH_CODE` env overrides.
- [x] Update `AuthSecurityTest.kt`: verify 5 failed attempts trigger the 5-minute block and add test for invisible BiDi characters + Persian digits in OTP verification.

## 3. Web Client (`web/packages/features/auth/`)
- [x] Create `useWebOtp.ts` implementing zero-permission Web OTP API (`navigator.credentials.get({ otp: { transport: ['sms'] } })`) with `AbortController` cleanup.
- [x] Update `useLoginController.ts`: integrate `useWebOtp`, centralize single auto-verify on 5 digits, clear `otpCode` on failed verify, and guard against resubmitting `lastFailedOtpRef`.
- [x] Update `LoginScreen.tsx`: remove duplicate auto-verify trigger from `onCodeChanged`.
- [x] Update `LoginScreen.test.tsx`: add tests for Web OTP auto-fill, clearing OTP on failed verification, and duplicate failed auto-submit guard.

## 4. Verification & Deploy
- [x] Run backend auth tests (`./gradlew :server:test --tests "ir.speaking.feature.user.*"`)
- [x] Run web checks (`pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build`)
- [ ] Stage only change-related files, commit (Conventional Commits), push to `develop`, and run `./scripts/deploy-develop.sh`
