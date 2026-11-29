# Design: Admin Users & Subscriptions

## Server & Web
- `AdminUserRouting` (`/api/admin/users`) and `AdminSubscriptionRouting` (`/api/admin/users/{userId}/subscriptions`, `/api/admin/subscriptions/{id}/cancel`) require `ADMIN_JWT_NAME` and record every mutation in `AuditLogService`.
- `UsersPage.tsx` integrates `UserDetailModal` and `GrantSubscriptionModal` for inline management.
