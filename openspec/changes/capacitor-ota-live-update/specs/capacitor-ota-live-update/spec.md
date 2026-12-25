# Spec Delta

## Purpose

ارائه سازوکار به‌روزرسانی زنده سلف‌هاست (Self-Hosted OTA Live Update) برای باندل React اپلیکیشن اندروید Capacitor در کانال‌های کافه‌بازار و مایکت بدون افت سرعت استارت‌آپ و با تضمین سازگاری نسخه نیتیو، یکپارچگی فایل و Rollback خودکار.

## ADDED Requirements

### Requirement: Silent Background OTA Check and Next-Launch Activation
The Android Capacitor client MUST notify the native updater that the active bundle is healthy immediately on startup, defer checking for updates until after initial mount so startup and splash flows are never blocked, throttle repeated checks on foreground resume (15-minute cooldown), and stage non-mandatory updates silently in the background for activation on the next cold launch.

#### Scenario: Startup marks active bundle healthy without blocking splash
- **WHEN** the Android Capacitor app starts up
- **THEN** the client calls native readiness notification immediately and does NOT block `SplashScreen` or `/api/v2/config` waiting for the OTA check response

#### Scenario: Non-mandatory update downloads silently and activates next launch
- **WHEN** `GET /api/v2/ota/latest` returns an available update with `mandatory: false`
- **THEN** the client downloads and verifies the bundle silently in the background and stages it so it activates only on the next cold launch without interrupting the active session

#### Scenario: Foreground resume throttling
- **WHEN** the app returns to foreground less than 15 minutes after the last OTA check
- **THEN** the client skips calling `GET /api/v2/ota/latest`

### Requirement: Mandatory OTA Hotfix Dialog
When an available update is marked `mandatory: true`, the client MUST complete background download and integrity verification first, then display a non-dismissible RTL Persian modal instructing the user to apply the update and reload immediately upon confirmation.

#### Scenario: Critical hotfix prompts immediate reload after download
- **WHEN** `GET /api/v2/ota/latest` returns `mandatory: true` and the bundle downloads and passes checksum verification
- **THEN** the client shows a non-dismissible RTL Persian dialog and switches to the verified bundle immediately when the user confirms

### Requirement: Automatic Rollback and Silent Failure Handling
The system MUST automatically roll back to the previous healthy or built-in APK bundle if a newly activated bundle fails to confirm readiness within the native timeout (10 seconds), and network, checksum, or archive errors MUST fail silently without crashing or blocking app usage.

#### Scenario: Boot failure triggers automatic rollback
- **WHEN** a newly activated OTA bundle crashes or fails to signal readiness within 10 seconds
- **THEN** the native updater automatically reverts to the previous healthy bundle or the built-in APK assets on the next launch

#### Scenario: Checksum mismatch or network error fails safely
- **WHEN** the OTA check times out, the bundle download fails, or the SHA-256 checksum does not match
- **THEN** the client discards the failed download, preserves the active bundle, and allows normal app operation without displaying an error dialog

### Requirement: Channel Isolation and Native Version Compatibility
The client MUST report its distribution channel (`cafebazaar` or `myket`), dynamic native `versionCode`, and current bundle version to the server; the server MUST only return an active release matching the requested channel and native version bounds, and the web/PWA build MUST never invoke OTA logic.

#### Scenario: Incompatible native version receives no update
- **WHEN** a client sends `nativeVersionCode: 11` and the active release for its channel requires `minNativeVersionCode: 12`
- **THEN** `GET /api/v2/ota/latest` returns `updateAvailable: false` with `release: null`

#### Scenario: Web channel disables OTA completely
- **WHEN** the application is built with `VITE_DISTRIBUTION_CHANNEL=web`
- **THEN** the client never calls `GET /api/v2/ota/latest` and never executes native updater methods

### Requirement: Self-Hosted Ktor OTA Check Endpoint with Redis Caching
The server SHALL expose `GET /api/v2/ota/latest` accepting `channel`, `nativeVersionCode`, and optional `currentBundleVersion`, returning `SuccessResponse<OtaCheckResponseDto>` backed by PostgreSQL with Redis caching and full OpenAPI 3.0.3 `.describe` metadata.

#### Scenario: Cache hit returns latest compatible release
- **WHEN** a client requests `GET /api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=12&currentBundleVersion=2.0.1`
- **THEN** the server responds with `200 OK` and `updateAvailable: true` along with `version`, `url`, `checksum`, `sizeBytes`, `mandatory`, `minNativeVersionCode`, and optional `releaseNotes`

#### Scenario: Same or newer bundle version reports up to date
- **WHEN** the client's `currentBundleVersion` matches the active release version for its channel
- **THEN** the server responds with `200 OK` and `updateAvailable: false`

### Requirement: Admin OTA Release Management APIs and Audit Logging
The server SHALL expose admin endpoints under `ADMIN_JWT_NAME` (`GET /api/admin/ota/releases`, `POST /api/admin/ota/releases`, `POST /api/admin/ota/releases/{id}/activate`, `POST /api/admin/ota/releases/{id}/deactivate`) that validate inputs, invalidate Redis cache immediately, record `AuditLogService` entries, and declare OpenAPI 3.0.3 `.describe` metadata.

#### Scenario: Admin publishes a validated release
- **WHEN** an authenticated admin sends `POST /api/admin/ota/releases` with a valid channel, HTTPS zip URL, 64-character hex SHA-256 checksum, and `minNativeVersionCode >= 1`
- **THEN** the server persists the release, invalidates the channel Redis cache, logs `OTA_RELEASE_PUBLISH` in `AuditLogService`, and returns `200 OK`

#### Scenario: Rejecting invalid release metadata
- **WHEN** an admin submits a non-HTTPS URL, an invalid SHA-256 checksum, an unknown channel, or `minNativeVersionCode < 1`
- **THEN** the server rejects the request with `400 Bad Request` and leaves persisted data unchanged

#### Scenario: Admin activates or deactivates a release for rollback
- **WHEN** an authenticated admin calls `POST /api/admin/ota/releases/{id}/activate` or `deactivate`
- **THEN** the server updates active release state transactionally, invalidates Redis cache immediately, logs `OTA_RELEASE_ACTIVATE` or `OTA_RELEASE_DEACTIVATE`, and returns `200 OK`

#### Scenario: Unauthenticated admin endpoint access
- **WHEN** a client calls any `/api/admin/ota/*` endpoint without a valid `ADMIN_JWT_NAME` token
- **THEN** the server rejects the request with `401 Unauthorized`

### Requirement: CLI Publish and Rollback Pipeline
The repository SHALL provide a CLI script `scripts/deploy-ota.sh` that builds a channel-isolated React bundle without sourcemaps, archives it with `index.html` at the zip root, computes SHA-256 and byte size, uploads it to `/var/www/aispeaking.ir/html/ota/<channel>/<version>.zip`, publishes it via the admin API, and supports `--rollback` and `--deactivate`.

#### Scenario: Publishing a new OTA bundle for a single channel
- **WHEN** an operator executes `scripts/deploy-ota.sh --channel cafebazaar --version 2.0.2 --min-native 12`
- **THEN** the script builds only the `cafebazaar` bundle without `.map` files, packages and verifies the zip archive, uploads it to the Nginx OTA directory, and registers it via `POST /api/admin/ota/releases`
