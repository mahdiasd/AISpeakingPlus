# پروپوزال: مستندسازی دیکشنری و انتخاب کلمات (Dictionary & Word Lookup)

## چرا (Why)

قابلیت جستجوی واژه و عبارت از داخل پیام‌های چت—شامل انتخاب تعاملی کلمات، ترجمه متنی متناسب با جمله، کش لکسیکون در PostgreSQL و Redis و فایل صوتی تلفظ—در پروژه پیاده‌سازی شده است و باید به عنوان Spec رسمی ثبت شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **انتخاب کلمه در چت (`WordTokenSelectorSheet` و `DictionaryDetailSheet`)**: تفکیک متن پیام AI به چیپ‌های قابل لمس برای انتخاب تک‌واژه یا عبارت چندکلمه‌ای.
- **جستجو و اعتبارسنجی (`POST /api/v2/dictionary/lookup`)**: بررسی ورودی با `WordInputValidator`، جستجو در کش `LexiconRepository` و Redis، و ارجاع موارد جدید به `DictionaryService`.
- **پخش صوت تلفظ (`/audio/{filename}` و `/audio_cache/words/{filename}`)**: ارائه فایل‌های `.mp3`/`.wav` کش‌شده با هدر کش طولانی‌مدت (`max-age=31536000, immutable`) و پشتیبانی از `GET` و `HEAD`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `11-dictionary`: انتخابگر توکن کلمه در چت، جستجوی هوشمند دیکشنری با کش و ارائه صوت تلفظ واژگان.

## دامنه اثر (Impact)

- **کلاینت**: `feature/chat/` (`WordTokenSelectorSheet.kt`, `DictionaryDetailSheet.kt`, `ChatViewModel.kt`)
- **سرور**: `server/.../feature/dictionary/` (`DictionaryRouting.kt`, `DictionaryService.kt`, `WordInputValidator.kt`)
