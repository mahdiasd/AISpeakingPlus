# طراحی فنی: مدیریت مراحل، مدیا و تست صدا

## سرور و وب
- `AdminStageRouting` و `AdminMediaRouting` تحت گارد `ADMIN_JWT_NAME` کار می‌کنند و تغییرات مراحل را در `AuditLogService` ثبت می‌نمایند.
- `SttRouting` اندپوینت‌های `/api/admin/stt/live` و `/api/admin/stt/transcribe` را برای `VoiceLabPage.tsx` فراهم می‌کند.
