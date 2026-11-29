# Tasks: Auth & Guest Session

## 1. Client Verification
- [x] Inspect `LoginViewModel.kt`, `LoginContract.kt`, and `LoginScreen.kt`
- [x] Inspect digit normalization, pending OTP restore, and `SyncGuestProgressUseCase`

## 2. Server Verification
- [x] Inspect `AuthRouting.kt` (`/api/v2/auth/otp/send`, `/otp/verify`, `/logout`, `/me`)
- [x] Inspect `AuthService.kt` (rate limits, cooldown, 3-attempt block, test bypass, `jti` blacklisting)
