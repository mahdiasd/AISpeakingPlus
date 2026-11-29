# Proposal: Admin Promo Codes, Announcements & Notifications

## Why

Administrative management of promo codes (CRUD, status toggle, redemption reports), broadcast announcements (CRUD, active toggle), and push notification dispatch is implemented in `admin-web` and `server/.../feature/admin/` and needs an OpenSpec baseline.

## What Changes

- **Promo Codes (`/api/admin/promo-codes`, `/{id}/status`, `/{id}/redemptions`, `PromoCodesPage.tsx`)**: Creates, edits, activates/deactivates, and deletes promo codes, and inspects redemption history (`PromoRedemptionsModal`).
- **Announcements (`/api/admin/announcements`, `/{id}/toggle-active`, `AnnouncementsPage.tsx`)**: Creates, edits, toggles active broadcast state (deactivating previous active announcements), and deletes announcements.
- **Push Dispatch (`/api/admin/notifications/send`, `NotificationsPage.tsx`)**: Sends targeted or topic-wide (`AISpeakingPublic`) push notifications with optional `stageId`, `screen`, `imageUrl`, and `url` deep-link payloads.

## Capabilities

### New Capabilities
- `18-admin-promo-announcements-notifications`: Admin promo code CRUD/redemptions, broadcast announcement management, and push notification dispatch.

## Impact

- **Web**: `PromoCodesPage.tsx`, `PromoCodeModal.tsx`, `PromoRedemptionsModal.tsx`, `AnnouncementsPage.tsx`, `NotificationsPage.tsx`
- **Server**: `AdminPromoRouting.kt`, `AdminAnnouncementRouting.kt`, `AdminNotificationRouting.kt`
