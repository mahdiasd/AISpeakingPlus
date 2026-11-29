# Design: Admin Promo Codes, Announcements & Notifications

## Server & Web
- `AdminPromoRouting`, `AdminAnnouncementRouting`, and `AdminNotificationRouting` require `ADMIN_JWT_NAME` and log every action via `AuditLogService`.
- `AnnouncementService` ensures at most one announcement is `isActive = true` at a time.
- `AdminNotificationRouting` (`POST /api/admin/notifications/send`) dispatches FCM messages with deep-link data (`stageId`, `screen`, `url`, `imageUrl`).
