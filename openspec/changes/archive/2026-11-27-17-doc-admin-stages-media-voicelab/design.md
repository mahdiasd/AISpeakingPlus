# Design: Admin Stages, Media & Voice Lab

## Server & Web
- `AdminStageRouting` (`/api/admin/stages`) and `AdminMediaRouting` (`/api/admin/media/upload`) require `ADMIN_JWT_NAME` and log stage changes to `AuditLogService`.
- `SttRouting` exposes `/api/admin/stt/live` and `/api/admin/stt/transcribe` under `ADMIN_JWT_NAME` for `VoiceLabPage.tsx`.
