# 04-auth-guest-session Specification

## Purpose

Defines mobile OTP registration and login, JWT issuance and blacklisting, security rate limiting, and guest session support with post-login progress synchronization.

## Requirements

### Requirement: Resilient Mobile and OTP Normalization
The system SHALL normalize Persian and Arabic digits (`۰-۹`, `٠-٩`) to Latin digits and accept `09XXXXXXXXX` 11-digit Iranian mobile numbers across JSON, form-urlencoded, raw body, and query parameters on `/api/v2/auth/otp/send` and `/api/v2/auth/otp/verify`.

#### Scenario: Mobile input with Persian numerals
- **WHEN** a user enters a mobile number using Persian numerals (`۰۹۱۲۳۴۵۶۷۸۹`) and requests an OTP
- **THEN** the system normalizes digits to ASCII, validates the 11-digit `09` format, and sends a 5-digit OTP

### Requirement: OTP Rate Limiting, Cooldown, and Brute-Force Protection
The server SHALL enforce a 60-second cooldown between OTP sends, a 120-second OTP TTL, a rate limit of 5 requests per 15 minutes, and a 5-minute temporary block after 3 failed verification attempts, while allowing the configured test bypass account (`09152413498` / `87799`).

#### Scenario: Resending OTP before 60-second cooldown expires
- **WHEN** a user calls `/api/v2/auth/otp/send` within 60 seconds of the previous send
- **THEN** the server rejects the request with `429 Too Many Requests`

#### Scenario: Successful verification with test bypass or valid OTP
- **WHEN** a user submits `09152413498` with `87799` (or a valid Redis-cached OTP) to `/api/v2/auth/otp/verify`
- **THEN** the server creates or retrieves the user and returns `AuthResponse` with a JWT Bearer token

### Requirement: JWT Session Retrieval and Logout Blacklisting
The server SHALL return the authenticated user profile on `GET /api/v2/auth/me` (rejecting suspended users with `403 Forbidden`) and blacklist the current token's `jti` in Redis on `POST /api/v2/auth/logout`.

#### Scenario: Signing out and invalidating active JWT
- **WHEN** an authenticated user calls `POST /api/v2/auth/logout`
- **THEN** the server stores the token `jti` in Redis until its remaining expiration time and returns success

### Requirement: Guest Mode Entry and Progress Synchronization
The client SHALL allow users to skip login as a guest via `LoginIntent.SkipGuestClicked` and SHALL invoke `SyncGuestProgressUseCase` upon successful OTP authentication to synchronize local guest progress with the authenticated account.

#### Scenario: Guest entry followed by later login synchronization
- **WHEN** a user skips login as a guest and later authenticates via mobile OTP
- **THEN** the user enters `MainRoute` immediately as a guest, and upon later login their local progress is synchronized to their account
