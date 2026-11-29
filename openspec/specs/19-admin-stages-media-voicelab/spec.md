# 19-admin-stages-media-voicelab Specification

## Purpose
Provides administrative stage CRUD and reordering, media asset uploading, and an interactive Voice Lab for testing Kokoro TTS voices and Sherpa-ONNX STT.

## Requirements

### Requirement: Admin Stage CRUD and Reordering
The server SHALL require `ADMIN_JWT_NAME` on `/api/admin/stages` to create, update, reorder (`POST /{id}/reorder` with `shiftSubsequent`), and delete stages while logging each mutation in `AuditLogService`.

#### Scenario: Reordering a stage in the admin editor
- **WHEN** an admin posts a new order index to `POST /api/admin/stages/{id}/reorder`
- **THEN** the server updates the stage order (shifting subsequent stages if requested) and records an audit log

### Requirement: Admin Media Upload and Voice Lab Testing
The server SHALL accept media uploads on `POST /api/admin/media/upload` and provide admin-authenticated STT endpoints (`/api/admin/stt/live`, `/api/admin/stt/transcribe`) alongside TTS endpoints for `VoiceLabPage`.

#### Scenario: Uploading stage cover media
- **WHEN** an admin uploads an image via `ImageDropzone` to `POST /api/admin/media/upload`
- **THEN** the server stores the file and returns the asset URL for the stage editor
