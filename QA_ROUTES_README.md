# راهنمای ساختار و صفحات تست وب‌اپ AiSpeakingPlus (مرجع ایجنت QA)

این فایل مرجع سریع مسیرها و صفحات اپلیکیشن وب **AiSpeakingPlus** برای ایجنت `AiSpeakingPlus QA` است تا بدون نیاز به اسکن کامل کدبیس در هر اجرا، مستقیماً صفحات را روی سرور ابری تست کند.

---

## ۱. آدرس سرور ابری و حساب تستی
- **آدرس پایه اپلیکیشن (Staging / Cloud):** `https://staging.aispeaking.ir/app/`
- **حساب تستی بدون پیامک (Bypass):**
  - شماره موبایل: `09152413498`
  - کد تایید ثابت: `87799`

---

## ۲. فهرست مسیرها و صفحات (`basename="/app"`)

| ردیف | نام صفحه | مسیر کامل (نسبت به دامنه) | فایل روت در کد | نکات تست |
|:---:|:---|:---|:---|:---|
| ۱ | اسپلش (Splash) | `/app/` | `web/apps/client-app/src/routes/SplashRoute.tsx` | بررسی ریدایرکت اولیه و لود کانفیگ |
| ۲ | معرفی (Intro) | `/app/intro` | `web/apps/client-app/src/routes/IntroRoute.tsx` | اسلایدهای معرفی و دکمه‌های شروع |
| ۳ | ورود (Login) | `/app/login` | `web/apps/client-app/src/routes/LoginRoute.tsx` | ورود با شماره `09152413498` و کد `87799`، و بررسی ورود مهمان (Guest) |
| ۴ | خانه (Home) | `/app/home` | `web/apps/client-app/src/routes/HomeRoute.tsx` | صفحه اصلی (مسیر `/app/main` به اینجا ریدایرکت می‌شود) |
| ۵ | فهرست مراحل (Stages) | `/app/stages` | `web/apps/client-app/src/routes/StageListRoute.tsx` | لیست مراحل و فیلترها / قفل مراحل |
| ۶ | چت مرحله (Chat) | `/app/chat/:stageId` | `web/apps/client-app/src/routes/ChatRoute.tsx` | باز کردن یک مرحله از `/app/stages` و تست چت، متون LTR/IPA و دکمه‌ها |
| ۷ | جعبه‌لایتنر (Leitner) | `/app/leitner` | `web/apps/client-app/src/routes/LeitnerRoute.tsx` | کارت‌ها و مرور واژگان |
| ۸ | رتبه‌بندی (Leaderboard) | `/app/leaderboard` | `web/apps/client-app/src/routes/LeaderboardRoute.tsx` | لیست رتبه‌بندی کاربران |
| ۹ | تعیین سطح (Placement Test) | `/app/placement-test` | `web/apps/client-app/src/routes/PlacementTestRoute.tsx` | فلو و سوالات تعیین سطح |
| ۱۰ | پروفایل و تنظیمات (Profile) | `/app/profile` | `web/apps/client-app/src/routes/ProfileRoute.tsx` | اطلاعات کاربر، تغییر تم روشن/تاریک و تنظیمات |
| ۱۱ | اشتراک و خرید (Subscription) | `/app/subscription` | `web/apps/client-app/src/routes/SubscriptionRoute.tsx` | پلن‌های اشتراک و دکمه‌های خرید |
| ۱۲ | نتیجه پرداخت (Payment Result) | `/app/payment-result` | `web/apps/client-app/src/routes/PaymentResultRoute.tsx` | بررسی نمایش وضعیت بازگشت از درگاه |

---

## ۳. نکات به‌روزرسانی
هر زمان صفحه یا مسیر جدیدی به `web/apps/client-app/src/App.tsx` اضافه یا حذف شد، جدول بالا را به‌روز کنید تا ایجنت QA بلافاصله آن را پوشش دهد.
