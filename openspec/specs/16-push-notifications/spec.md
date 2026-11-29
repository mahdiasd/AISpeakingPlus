# 16-push-notifications Specification

## Purpose
Provides device and web push token registration (`FCM` / Web Push), persistence in `DeviceTokensTable`, and automatic topic subscription for broadcast notifications.

## Requirements

### Requirement: Device and Web Push Token Registration
The server SHALL accept push token registrations on `POST /api/v1/notifications/register-token` (and optionally via `/api/v2/config`), rejecting blank tokens and upserting non-blank tokens into `DeviceTokensTable` with `userId`, `platform`, `topic`, `deviceName`, and `appVersion`.

#### Scenario: Registering a new device FCM token
- **WHEN** a client posts a non-blank `token` to `POST /api/v1/notifications/register-token`
- **THEN** the server persists or updates the token in `DeviceTokensTable` and subscribes it to the target Firebase topic (default `AISpeakingPublic`)
