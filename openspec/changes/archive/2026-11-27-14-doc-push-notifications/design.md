# Design: Push Notifications

## Server (`DeviceTokenService`, `AdminNotificationRouting`)
- `POST /api/v1/notifications/register-token` accepts `RegisterTokenRequest` and delegates to `DeviceTokenService.registerOrUpdateToken(...)`.
- `DeviceTokenService` upserts the token row in `DeviceTokensTable` and calls `adminNotificationService.subscribeTokenToTopic(cleanToken, cleanTopic)` (default topic `AISpeakingPublic`).
- `ConfigRouting` also registers `firebaseToken` if included in `POST /api/v1|v2/config`.
