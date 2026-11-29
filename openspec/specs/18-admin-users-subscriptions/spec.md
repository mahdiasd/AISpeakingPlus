# 18-admin-users-subscriptions Specification

## Purpose
Enables administrators to search and inspect users, update account status (active/suspended), and grant or cancel user subscriptions with full audit logging.

## Requirements

### Requirement: Admin User Listing, Inspection, and Status Control
The server SHALL require `ADMIN_JWT_NAME` on `/api/admin/users` to list/search users, retrieve user details (`GET /{userId}`), and update user status (`POST /{userId}/status`) while logging an audit entry.

#### Scenario: Suspending a user from the admin panel
- **WHEN** an admin submits a status change to `SUSPENDED` with a reason on `POST /api/admin/users/{userId}/status`
- **THEN** the server updates the user status, records an audit log, and blocks future user API access

### Requirement: Admin Subscription Grant and Cancellation
The server SHALL allow admins to view a user's subscriptions (`GET /api/admin/users/{userId}/subscriptions`), grant a subscription (`POST /api/admin/users/{userId}/subscriptions/grant`), and cancel an existing subscription (`POST /api/admin/subscriptions/{id}/cancel`) with audit logging.

#### Scenario: Granting a manual subscription to a user
- **WHEN** an admin submits `planType`, `durationDays`, and `reason` in `GrantSubscriptionModal`
- **THEN** the server creates an active subscription for the user and logs the grant in `AuditLogService`
