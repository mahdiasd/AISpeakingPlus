# پروپوزال: مستندسازی ورود ادمین، داشبورد و لاگ‌ها (Admin Auth, Dashboard & Audit)

## چرا (Why)

جریان ورود ادمین، داشبورد آمار کلی سیستم و ثبت لاگ فعالیت‌های مدیریتی در `admin-web` و سرور پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **ورود ادمین (`/api/admin/auth/login`، `/me`، `LoginPage.tsx`)**: احراز هویت مدیران، صدور توکن `ADMIN_JWT_NAME` و بررسی نشست فعال.
- **داشبورد آمار (`/api/admin/dashboard/stats`، `DashboardPage.tsx`)**: نمایش شاخص‌های کلیدی کاربران، اشتراک‌ها و مراحل.
- **لاگ فعالیت‌ها (`/api/admin/audit-logs`، `AuditLogsPage.tsx`)**: ثبت و جستجوی رویدادهای مدیریتی از طریق `AuditLogService` و `AdminAuditTable`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `15-admin-auth-dashboard-audit`: احراز هویت ادمین، داشبورد آمار سیستم و ثبت لاگ ممیزی (Audit Log).

## دامنه اثر (Impact)

- **وب**: `admin-web/src/pages/` (`LoginPage.tsx`, `DashboardPage.tsx`, `AuditLogsPage.tsx`)
- **سرور**: `server/.../feature/admin/auth/`, `dashboard/`, `audit/`
