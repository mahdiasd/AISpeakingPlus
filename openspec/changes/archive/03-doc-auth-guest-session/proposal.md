# Proposal: Auth & Guest Session

## Why

Mobile OTP authentication, JWT session management with Redis token blacklisting, guest-mode entry, and guest-to-user progress synchronization are implemented across client and server and need a formal OpenSpec baseline.

## What Changes

- **OTP Send & Verify (`/api/v2/auth/otp/send`, `/api/v2/auth/otp/verify`)**: Normalizes Persian/Arabic digits and `09XXXXXXXXX` 11-digit mobile numbers, enforces 60s cooldown, 120s TTL, 5 requests per 15 minutes rate limit, 5-minute block after 3 failed attempts, and supports the test bypass account (`09152413498` / `87799`).
- **JWT Session & Logout (`/api/v2/auth/me`, `/api/v2/auth/logout`)**: Issues JWT Bearer tokens, rejects suspended users with `403 Forbidden`, and blacklists token `jti` in Redis on logout.
- **Guest Mode & Progress Sync**: Supports `LoginIntent.SkipGuestClicked` and invokes `SyncGuestProgressUseCase` upon successful OTP login.

## Capabilities

### New Capabilities
- `03-auth-guest-session`: Mobile OTP authentication, rate limiting/brute-force protection, JWT lifecycle, and guest mode with progress sync.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/auth/` (`LoginViewModel`, `LoginContract`, `LoginScreen`), `domain/usecase/auth/`, `SyncGuestProgressUseCase`
- **Server**: `server/.../feature/user/routing/AuthRouting.kt`, `AuthService.kt`, `AuthDtos.kt`
