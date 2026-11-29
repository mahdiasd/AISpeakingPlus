# پروپوزال: مستندسازی مدیریت مراحل، مدیا و تست صدا (Admin Stages, Media & Voice Lab)

## چرا (Why)

امکان ساخت، ویرایش، مرتب‌سازی و حذف مراحل داستانی، آپلود تصاویر و محیط آزمایشگاهی تست STT/TTS (Voice Lab) در پنل ادمین پیاده‌سازی شده است و باید در OpenSpec مستند شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **مدیریت مراحل (`/api/admin/stages`، `/{id}/reorder`، `StagesListPage.tsx`، `StageEditorPage.tsx`)**: ساخت، ویرایش، تغییر ترتیب (`shiftSubsequent`) و حذف مراحل همراه با ثبت لاگ ممیزی.
- **آپلود مدیا (`/api/admin/media/upload`، `ImageDropzone.tsx`)**: آپلود تصاویر کاور مراحل و فایل‌های چندرسانه‌ای.
- **آزمایشگاه صدا (`VoiceLabPage.tsx`، `/api/admin/stt/*`، `/api/v2/tts/*`)**: تست صداهای Kokoro TTS و استریم/تبدیل گفتار Sherpa-ONNX STT.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `17-admin-stages-media-voicelab`: مدیریت و مرتب‌سازی مراحل، آپلود مدیا و تست STT/TTS در پنل ادمین.

## دامنه اثر (Impact)

- **وب**: `StagesListPage.tsx`، `StageEditorPage.tsx`، `VoiceLabPage.tsx`
- **سرور**: `AdminStageRouting.kt`، `AdminMediaRouting.kt`، `SttRouting.kt`، `TtsRouting.kt`
