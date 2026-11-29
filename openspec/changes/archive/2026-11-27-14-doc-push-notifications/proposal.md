# Proposal: Push Notifications

## Why

Device and web push token registration (`FCM` / Web Push) and topic subscription (`AISpeakingPublic`) are implemented across `DeviceTokenService`, `AdminNotificationRouting`, `ConfigRouting`, and `admin-web` and need an OpenSpec baseline.

## What Changes

- **Token Registration (`POST /api/v1/notifications/register-token` & `/api/v2/config`)**: Upserts device tokens into `DeviceTokensTable` (with `userId`, `platform`, `topic`, `deviceName`, `appVersion`) and subscribes the token to the Firebase topic.
- **Web Push Support (`admin-web/src/utils/firebasePush.ts`, `firebase-messaging-sw.js`)**: Requests browser notification permission and registers web FCM tokens.

## Capabilities

### New Capabilities
- `14-push-notifications`: Device/web FCM token registration, topic subscription, and persistence in `DeviceTokensTable`.

## Impact

- **Client / Web**: `admin-web/src/utils/firebasePush.ts`, mobile FCM integration, `ConfigRouting`
- **Server**: `server/.../feature/notification/service/DeviceTokenService.kt`, `DeviceTokensTable.kt`, `AdminNotificationRouting.kt` (`/api/v1/notifications/register-token`)
