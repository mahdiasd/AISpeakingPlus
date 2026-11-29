# طراحی فنی: مدیریت کاربران و اشتراک‌ها

## سرور و وب
- `AdminUserRouting` و `AdminSubscriptionRouting` با احراز هویت `ADMIN_JWT_NAME` محافظت شده و تمام تغییرات را در `AuditLogService` ثبت می‌کنند.
- `UsersPage.tsx` از `UserDetailModal` و `GrantSubscriptionModal` برای نمایش جزئیات و اعطای اشتراک استفاده می‌کند.
