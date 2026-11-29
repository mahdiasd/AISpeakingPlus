# طراحی فنی: جعبه لایتنر و فلش‌کارت (Leitner Box)

## سرور (`feature/leitner`)
- `LeitnerRouting` اندپوینت‌های احراز هویت‌شده را زیر `/api/v2/leitner` و `/api/leitner` ثبت می‌کند (`GET /cards`، `POST /cards`، `POST /review`، `GET/POST /reminder-time`، `GET /stats`، `GET /box-counts` و `DELETE /cards/{cardId}`).
- `LeitnerService` فواصل `BOX_INTERVAL_DAYS = {1: 1, 2: 3, 3: 7, 4: 14, 5: 30}` را اعمال کرده، `customWord` را با `WordInputValidator` اعتبارسنجی می‌کند و تنظیمات یادآور را با پیشوند `leitner:reminder:` در Redis نگه می‌دارد.
