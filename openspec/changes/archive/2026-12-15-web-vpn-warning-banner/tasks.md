# چک‌لیست پیاده‌سازی: بنر هشدار فیلترشکن

## ۱. بک‌اند (Ktor)
- [x] افزودن فیلد `isNonIranIp: Boolean = false` به `ConfigResponseDto` در `server/src/main/kotlin/ir/speaking/feature/config/dto/ConfigDtos.kt`
- [x] خواندن هدر `ar-real-country` در `ConfigRouting.kt` و محاسبه `isNonIranIp` (مقدار `true` فقط وقتی هدر موجود و غیر از `IR` باشد)
- [x] بررسی/تضمین عبور هدر `ar-real-country` در Nginx سرور استیجینگ (هدرهای استاندارد بدون آندرلاین در `proxy_pass` به‌صورت پیش‌فرض منتقل می‌شوند)

## ۲. پکیج‌های وب (`domain` و `api-client`)
- [x] افزودن `isNonIranIp?: boolean` به تایپ کانفیگ در `web/packages/domain`
- [x] مپ کردن `isNonIranIp` از پاسخ `/api/v2/config` در `web/packages/api-client`

## ۳. رابط کاربری وب (`web/apps/client-app`)
- [x] ساخت کامپوننت `VpnWarningBanner` تمام‌عرض با ارتفاع بسیار کم، چیدمان RTL، دکمه بستن (`×`) و پشتیبانی از تم روشن/تاریک و `safe-area-inset-top`
- [x] اتصال `VpnWarningBanner` در `App.tsx` با مدیریت وضعیت بسته‌شدن در State حافظه (حفظ عدم نمایش تا زمان رفرش صفحه)

## ۴. تست و اعتبارسنجی
- [x] اجرای `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build`
- [x] تست Playwright در ویوپورت دسکتاپ (`1280x900`) و موبایل (`390x844`) در هر دو تم روشن و تاریک (شبیه‌سازی `isNonIranIp: true`، بررسی ارتفاع کم بنر، عملکرد دکمه بستن و نمایش مجدد پس از رفرش)
