# Proposal: Admin Users & Subscriptions

## Why

Administrative user management (listing, searching, inspecting details, suspending/activating) and subscription overrides (listing, granting, and canceling subscriptions) are implemented in `admin-web` and `server/.../feature/admin/` and need an OpenSpec baseline.

## What Changes

- **User Management (`/api/admin/users`, `/{userId}`, `/{userId}/status`, `UsersPage.tsx`, `UserDetailModal.tsx`)**: Paginated user listing/search, detailed user inspection, and status updates (`ACTIVE`/`SUSPENDED`) with audit logging.
- **Subscription Management (`/api/admin/users/{userId}/subscriptions`, `/grant`, `/api/admin/subscriptions/{id}/cancel`, `GrantSubscriptionModal.tsx`)**: Inspects user subscription history, grants manual subscriptions (`planType`, `durationDays`, `reason`), and cancels active subscriptions with audit logging.

## Capabilities

### New Capabilities
- `16-admin-users-subscriptions`: Admin user search/detail/status management and manual subscription grant/cancellation.

## Impact

- **Web**: `admin-web/src/pages/UsersPage.tsx`, `components/users/UserDetailModal.tsx`, `GrantSubscriptionModal.tsx`
- **Server**: `server/.../feature/admin/user/`, `server/.../feature/admin/subscription/`
