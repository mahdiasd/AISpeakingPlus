# Design: Admin Auth, Dashboard & Audit Logs

## Web & Server
- `AdminAuthRouting` exposes `POST /api/admin/auth/login` and authenticated `GET /api/admin/auth/me` using `ADMIN_JWT_NAME`.
- `AdminDashboardRouting` exposes `GET /api/admin/dashboard/stats` and `GET /api/admin/audit-logs` protected by `ADMIN_JWT_NAME`.
- `AuditLogService` logs actor ID, action type, target entity, and structured metadata into `AdminAuditTable`.
