# Proposal: Admin Stages, Media & Voice Lab

## Why

Stage authoring (create, edit, reorder, delete), media image uploading, and interactive STT/TTS testing (Voice Lab) are implemented across `admin-web` and `server/.../feature/admin/` and need an OpenSpec baseline.

## What Changes

- **Stage CRUD & Reorder (`/api/admin/stages`, `/{id}`, `/{id}/reorder`, `StagesListPage.tsx`, `StageEditorPage.tsx`)**: Creates, updates, reorders (`shiftSubsequent`), and deletes story stages with audit logging.
- **Media Upload (`/api/admin/media/upload`, `ImageDropzone.tsx`)**: Handles multipart image uploads for stage covers and assets.
- **Voice Lab (`VoiceLabPage.tsx`, `/api/admin/stt/live`, `/api/admin/stt/transcribe`, `/api/v2/tts/*`)**: Tests Kokoro TTS voices (`VoiceDropdown.tsx`) and Sherpa-ONNX STT streaming/transcription in the admin panel.

## Capabilities

### New Capabilities
- `17-admin-stages-media-voicelab`: Admin stage CRUD/reordering, media upload, and STT/TTS Voice Lab testing.

## Impact

- **Web**: `admin-web/src/pages/` (`StagesListPage.tsx`, `StageEditorPage.tsx`, `VoiceLabPage.tsx`), `ImageDropzone.tsx`, `VoiceDropdown.tsx`
- **Server**: `AdminStageRouting.kt`, `AdminMediaRouting.kt`, `SttRouting.kt`, `TtsRouting.kt`
