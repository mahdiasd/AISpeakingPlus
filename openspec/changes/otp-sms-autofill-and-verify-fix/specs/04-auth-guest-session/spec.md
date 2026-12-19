# Delta Specification: 04-auth-guest-session

## MODIFIED Requirements

### Requirement: Resilient Mobile and OTP Normalization
The system SHALL normalize Persian and Arabic digits (`۰-۹`, `٠-٩`) to Latin digits and strip all non-digit characters (including whitespace and invisible Unicode BiDi/formatting characters such as `\u200E`, `\u200F`, `\u202A`, `\u202C`, `\u2066`, `\u2069`, `\u200C`, and `\u00A0`) from submitted OTP codes across routing and service layers, while accepting `09XXXXXXXXX` 11-digit Iranian mobile numbers across JSON, form-urlencoded, raw body, and query parameters on `/api/v2/auth/otp/send` and `/api/v2/auth/otp/verify`.

#### Scenario: Mobile input with Persian numerals
- **WHEN** a user enters a mobile number using Persian numerals (`۰۹۱۲۳۴۵۶۷۸۹`) and requests an OTP
- **THEN** the system normalizes digits to ASCII, validates the 11-digit `09` format, and sends a 5-digit OTP

#### Scenario: OTP submitted with invisible BiDi marks or Persian numerals
- **WHEN** a user pastes or auto-fills a valid 5-digit OTP wrapped in invisible BiDi characters (e.g., `\u200E۸۷۷۹۹\u200F`) or spaces
- **THEN** both client and server strip non-digit characters, normalize to ASCII digits, and accept the valid OTP

### Requirement: OTP Rate Limiting, Cooldown, and Brute-Force Protection
The server SHALL enforce a 60-second cooldown between OTP sends, a 120-second OTP TTL, a rate limit of 5 requests per 15 minutes, and a **5-minute temporary block after 5 failed verification attempts**, while allowing the configured test bypass account (`09152413498` / `87799`). Redis string keys for OTP codes and auth flags SHALL use `StringCodec.INSTANCE` to avoid binary codec mismatches.

#### Scenario: Resending OTP before 60-second cooldown expires
- **WHEN** a user calls `/api/v2/auth/otp/send` within 60 seconds of the previous send
- **THEN** the server rejects the request with `429 Too Many Requests`

#### Scenario: Brute-force protection after 5 failed attempts
- **WHEN** a user submits an invalid OTP for the same non-bypass mobile number 4 consecutive times
- **THEN** the server responds with `401 Unauthorized` on each of the first 4 attempts
- **AND WHEN** the user submits a 5th invalid OTP
- **THEN** the server blocks the mobile number for 5 minutes and responds with `429 Too Many Requests` mentioning 5 failed attempts and the 5-minute block

#### Scenario: Successful verification with test bypass or valid OTP
- **WHEN** a user submits `09152413498` with `87799` (or a valid Redis-cached OTP) to `/api/v2/auth/otp/verify`
- **THEN** the server creates or retrieves the user and returns `AuthResponse` with a JWT Bearer token

## ADDED Requirements

### Requirement: Zero-Permission SMS OTP Auto-Fill and Retry Guard
The React web client SHALL support zero-permission SMS OTP auto-fill without requesting SMS read permissions by combining `autoComplete="one-time-code"` (for iOS Safari QuickType and mobile OS keyboards) with the Web OTP API (`navigator.credentials.get({ otp: { transport: ['sms'] }, signal })` for Chrome Android and supporting browsers), while aborting any pending listener when leaving `ENTER_OTP`, submitting, or unmounting. The client SHALL guard against accidentally exhausting retry attempts by clearing `otpCode` after a failed verification response and preventing duplicate auto-submission of the same failed code.

#### Scenario: Web OTP API populates and auto-verifies incoming SMS code
- **WHEN** the user is on the `ENTER_OTP` step in a browser supporting `OTPCredential` and an SMS matching the origin delivers a 5-digit code
- **THEN** `useWebOtp` extracts and normalizes the 5-digit code, populates `otpCode`, and triggers a single verification attempt

#### Scenario: Browser without Web OTP API falls back gracefully
- **WHEN** the user is on `ENTER_OTP` in a browser without `OTPCredential` support (such as iOS Safari)
- **THEN** no runtime error occurs, `autoComplete="one-time-code"` remains active on the numeric input, and the user can accept the OS keyboard suggestion or enter digits manually

#### Scenario: Failed OTP clears input and prevents duplicate auto-submit
- **WHEN** `POST /api/v2/auth/otp/verify` returns a failure (e.g., `401`)
- **THEN** the client clears `otpCode`, displays the server error message, and prevents automatic re-submission of the same failed code

### Requirement: Configurable sms.ir OTP Template Alignment
The server `SmsApiService` SHALL send OTP SMS messages via `https://api.sms.ir/v1/send/verify` using the approved `AiSpeakingKtor` template contract (`templateId = 715365`, parameters `OTP_CODE` and `HASH_CODE`), with `SMS_TEMPLATE_ID` and `SMS_HASH_CODE` configurable via environment variables and defaulting to `715365` and `sEkR5IGvUNM` respectively.

#### Scenario: Default sms.ir template parameters match AiSpeakingKtor
- **WHEN** `SMS_TEMPLATE_ID` and `SMS_HASH_CODE` environment variables are not overridden
- **THEN** `SmsApiService` sends `templateId = 715365` with `OTP_CODE` set to the generated 5-digit code and `HASH_CODE` set to `sEkR5IGvUNM`
