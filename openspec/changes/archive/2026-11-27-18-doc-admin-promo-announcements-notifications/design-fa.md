# طراحی فنی: مدیریت کد تخفیف، اطلاعیه‌ها و پوش

## سرور و وب
- `AdminPromoRouting`، `AdminAnnouncementRouting` و `AdminNotificationRouting` تحت احراز هویت `ADMIN_JWT_NAME` کار کرده و عملیات را در `AuditLogService` ثبت می‌کنند.
- `AnnouncementService` هنگام فعال کردن یک اطلاعیه جدید، سایر اطلاعیه‌های فعال را به‌صورت خودکار غیرفعال می‌کند.
