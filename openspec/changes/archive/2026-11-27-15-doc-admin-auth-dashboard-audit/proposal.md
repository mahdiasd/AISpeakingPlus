# Proposal: Admin Auth, Dashboard & Audit Logs

## Why

The admin panel authentication flow, system-wide KPI dashboard, and admin audit trail are implemented across `admin-web` and `server/.../feature/admin/` and need an official OpenSpec baseline.

## What Changes

- **Admin Auth (`/api/admin/auth/login`, `/api/admin/auth/me`, `LoginPage.tsx`)**: Authenticates admin credentials against `AdminUserTable`, issues `ADMIN_JWT_NAME` tokens, and validates active admin sessions.
- **Dashboard Stats (`/api/admin/dashboard/stats`, `DashboardPage.tsx`)**: Aggregates user, subscription, stage, and system metrics for the admin overview.
- **Audit Logs (`/api/admin/audit-logs`, `AuditLogsPage.tsx`)**: Records and queries administrative mutations (`AuditLogService`, `AdminAuditTable`).

## Capabilities

### New Capabilities
- `15-admin-auth-dashboard-audit`: Admin JWT authentication, KPI dashboard stats, and immutable audit log tracking.

## Impact

- **Web**: `admin-web/src/pages/` (`LoginPage.tsx`, `DashboardPage.tsx`, `AuditLogsPage.tsx`), `AuthContext.tsx`
- **Server**: `server/.../feature/admin/auth/`, `dashboard/`, `audit/`
