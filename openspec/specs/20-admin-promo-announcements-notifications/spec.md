# 20-admin-promo-announcements-notifications Specification

## Purpose
Enables administrators to manage promo codes and redemptions, broadcast announcements, and dispatch push notifications with deep-link payloads.

## Requirements

### Requirement: Admin Promo Code CRUD and Redemptions
The server SHALL require `ADMIN_JWT_NAME` on `/api/admin/promo-codes` to create, update, toggle status (`PATCH /{id}/status`), delete promo codes, and list redemption history (`GET /{id}/redemptions`) with audit logging.

#### Scenario: Toggling promo code status
- **WHEN** an admin patches `/{id}/status` on `/api/admin/promo-codes`
- **THEN** the server updates `isActive` and records the change in `AuditLogService`

### Requirement: Admin Broadcast Announcements Management
The server SHALL require `ADMIN_JWT_NAME` on `/api/admin/announcements` to create, update, toggle active state (`POST /{id}/toggle-active`), and delete announcements, deactivating previously active announcements when activating a new one.

#### Scenario: Activating a new broadcast announcement
- **WHEN** an admin creates or toggles an announcement with `isActive = true`
- **THEN** the server deactivates any previously active announcement, activates the target one, and logs an audit entry

### Requirement: Admin Push Notification Dispatch
The server SHALL dispatch FCM notifications on `POST /api/admin/notifications/send` targeting `topic` (default `AISpeakingPublic`) or specific targets with optional `stageId`, `screen`, `imageUrl`, and `url` deep-link data, logging the action in `AuditLogService`.

#### Scenario: Sending a broadcast notification with deep-link payload
- **WHEN** an admin submits title, body, and optional `stageId`/`screen` in `NotificationsPage`
- **THEN** the server dispatches the FCM payload and records an audit log
