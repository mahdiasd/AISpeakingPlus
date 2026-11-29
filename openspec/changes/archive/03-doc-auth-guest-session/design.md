# Design: Auth & Guest Session

## Client (`feature/auth`)
- `LoginViewModel` manages `LoginUiState` (`LoginStep`, countdown timer, field/general errors) and restores `ENTER_OTP` if `getPendingOtpPhone()` is non-blank.
- `normalizeDigits()` converts Persian/Arabic numerals to ASCII digits; `isValidIranianPhone` checks 11 digits starting with `09`.
- On `VerifyOtpUseCase` success, `SyncGuestProgressUseCase` synchronizes local guest progress.

## Server (`AuthRouting`, `AuthService`)
- `AuthService` stores OTP codes (`OTP_TTL_SECONDS = 120`), cooldowns (`60s`), rate limits (`5` per `15m`), blocks (`5m` after `3` failures under `auth:blocked:<mobile>`), and blacklisted `jti` entries in Redis with `ConcurrentHashMap` fallbacks for unit tests.
- Suspended users trigger `AccountSuspendedException` (`403 Forbidden`) on `/otp/verify` and `/me`.
