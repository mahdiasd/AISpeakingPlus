# پروپوزال: مستندسازی جعبه لایتنر و فلش‌کارت (Leitner Box)

## چرا (Why)

سیستم مرور با فاصله ۵ جعبه‌ای لایتنر—شامل افزودن کارت از دیکشنری یا دستی، فواصل مرور ۱/۳/۷/۱۴/۳۰ روزه، جریمه یک پله بازگشت در فراموشی، آمار کارت‌ها و یادآور روزانه—در کلاینت و سرور پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **مدیریت کارت‌ها (`/api/v2/leitner/cards`, `/cards/{cardId}`, `/stats`, `/box-counts`)**: دریافت کارت‌ها با فیلتر `box` یا `dueOnly`، افزودن با `lexiconId` یا `customWord` معتبر، حذف کارت و گزارش آمار.
- **مرور کارت (`POST /api/v2/leitner/review`)**: ارتقای یک پله‌ای کارت در صورت یادآوری (با فواصل ۱، ۳، ۷، ۱۴ و ۳۰ روز) و کاهش یک پله‌ای (حداقل جعبه ۱) در صورت فراموشی.
- **یادآور روزانه (`GET`/`POST /api/v2/leitner/reminder-time`)**: ذخیره ساعت یادآور (`HH:mm`) و وضعیت فعال بودن آن در Redis و دیتابیس.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `12-leitner-box`: مدیریت فلش‌کارت‌های ۵ جعبه‌ای لایتنر، الگوریتم مرور با فاصله، آمار و تنظیم یادآور روزانه.

## دامنه اثر (Impact)

- **کلاینت**: `feature/leitner/`، `feature/main/JourneyMapScreen.kt`
- **سرور**: `server/.../feature/leitner/` (`LeitnerRouting.kt`, `LeitnerService.kt`, `UserFlashcardTable.kt`)
