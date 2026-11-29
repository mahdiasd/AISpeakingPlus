# 17-admin-auth-dashboard-audit Specification

## Purpose
Defines admin JWT authentication, KPI dashboard statistics retrieval, and administrative audit log recording and querying.

## Requirements

### Requirement: Admin Authentication and Session Validation
The server SHALL authenticate admin credentials on `POST /api/admin/auth/login` (issuing an `ADMIN_JWT_NAME` token) and return the active admin principal on `GET /api/admin/auth/me`.

#### Scenario: Successful admin login and session check
- **WHEN** an admin submits valid credentials to `POST /api/admin/auth/login`
- **THEN** the server returns an admin JWT token, and `GET /api/admin/auth/me` returns the admin profile

### Requirement: Admin Dashboard Statistics and Audit Logs
The server SHALL require `ADMIN_JWT_NAME` authentication on `GET /api/admin/dashboard/stats` and `GET /api/admin/audit-logs` to serve aggregated system KPIs and paginated admin activity logs.

#### Scenario: Viewing dashboard KPIs and audit trail
- **WHEN** an authenticated admin opens `DashboardPage` or `AuditLogsPage`
- **THEN** `admin-web` fetches and displays system metrics and recorded administrative actions
