# طراحی فنی: دیکشنری و انتخاب کلمات (Dictionary & Word Lookup)

## کلاینت (`feature/chat`)
- `WordTokenSelectorSheet` جمله `wordSelectorSentence` را به چیپ‌های قابل انتخاب تفکیک می‌کند و `DictionaryDetailSheet` ریشه، فونتیک، نقش دستوری، معنای متناسب با متن و دکمه افزودن به لایتنر را نمایش می‌دهد.

## سرور (`feature/dictionary`)
- `DictionaryRouting` اندپوینت `POST /lookup` را زیر `/api/v2/dictionary` و `/api/dictionary` با احراز هویت اختیاری ثبت می‌کند و فایل‌های صوتی را در `/audio/{filename}` و `/audio_cache/words/{filename}` ارائه می‌دهد.
- `DictionaryService` ورودی را با `WordInputValidator` بررسی کرده و پیش از فراخوانی سرویس هوش مصنوعی، کش `LexiconRepository` را جستجو می‌کند.
