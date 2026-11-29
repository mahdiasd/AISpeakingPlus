# وظایف پیاده‌سازی و تایید: معماری و قراردادهای مشترک

## ۱. بررسی و ثبت قراردادهای کلاینت
- [x] بررسی ساختار ماژول‌های `domain`, `data`, `network`, `sharedUI`, `navigation` و الگوی MVI
- [x] مستندسازی `AppRoute`، `AppNavigation` و `AppDeepLinkManager` در `navigation/`
- [x] مستندسازی استانداردهای RTL (`AppBackButton` در Start و عنوان وسط‌چین)

## ۲. بررسی و ثبت قراردادهای سرور
- [x] بررسی چرخه راه‌اندازی Ktor در `Application.kt` و هسته `ir.speaking.core.*`
- [x] مستندسازی احراز هویت دوگانه JWT (`USER_JWT_NAME` و `ADMIN_JWT_NAME`) و لیست سیاه توکن
- [x] مستندسازی `StatusPages` در `RoutingException.kt` و خروجی OpenAPI 3.0.3 در `Routing.kt`
