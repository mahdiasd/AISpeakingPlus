# طراحی فنی: ورود ادمین، داشبورد و لاگ‌ها

## وب و سرور
- `AdminAuthRouting` اندپوینت‌های `POST /api/admin/auth/login` و `GET /api/admin/auth/me` را با گارد `ADMIN_JWT_NAME` ارائه می‌دهد.
- `AdminDashboardRouting` آمار داشبورد (`/api/admin/dashboard/stats`) و لیست لاگ‌ها (`/api/admin/audit-logs`) را ارائه می‌نماید.
- `AuditLogService` تمام تغییرات ادمین را در `AdminAuditTable` ثبت می‌کند.
