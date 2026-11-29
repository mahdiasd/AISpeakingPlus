# پروپوزال: مستندسازی صفحه لندینگ وب (Landing Page)

## چرا (Why)

صفحه فرود عمومی وب‌سایت (`AppHomePage.tsx` در مسیر `/`) برای معرفی محصول، سناریوها، جعبه لایتنر، تعرفه‌ها، سوالات متداول و هدایت به وب‌اپ (`/app/`) پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **بخش‌های صفحه لندینگ (`AppHomePage.tsx`)**: شامل `LandingNavbar`، `LandingHero`، `LandingStats`، `LandingFeatures`، `LandingLeitner`، `LandingPricing`، `LandingFaq` و `LandingFooter`.
- **جداسازی باندل و ورود به وب‌اپ**: بارگذاری تنبل (Lazy-load) روت‌های `/admin/*` در `App.tsx` و هدایت دکمه‌های شروع به `/app/`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `19-landing-page`: صفحه معرفی عمومی وب‌سایت، نمایش امکانات، لایتنر، تعرفه‌ها، سوالات متداول و ورود به وب‌اپ.

## دامنه اثر (Impact)

- **وب**: `admin-web/src/App.tsx`، `admin-web/src/pages/AppHomePage.tsx`، `admin-web/src/components/landing/*`
