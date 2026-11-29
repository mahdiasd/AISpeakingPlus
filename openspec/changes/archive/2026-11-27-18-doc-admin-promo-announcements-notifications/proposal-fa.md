# پروپوزال: مستندسازی مدیریت کد تخفیف، اطلاعیه‌ها و پوش (Admin Promo, Announcements & Notifications)

## چرا (Why)

مدیریت کدهای تخفیف و گزارش مصرف، مدیریت اطلاعیه‌های درون‌برنامه‌ای و ارسال پوش نوتیفیکیشن از پنل ادمین پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **کدهای تخفیف (`/api/admin/promo-codes`، `/{id}/status`، `/{id}/redemptions`، `PromoCodesPage.tsx`)**: ساخت، ویرایش، تغییر وضعیت، حذف و مشاهده گزارش مصرف کدها.
- **اطلاعیه‌ها (`/api/admin/announcements`، `/{id}/toggle-active`، `AnnouncementsPage.tsx`)**: ساخت، ویرایش، فعال/غیرفعال‌سازی (با غیرفعال کردن اطلاعیه قبلی) و حذف.
- **ارسال پوش (`/api/admin/notifications/send`، `NotificationsPage.tsx`)**: ارسال پوش به تاپیک یا تارگت مشخص همراه با فیلدهای ناوبری (`stageId`، `screen`، `imageUrl`، `url`).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `18-admin-promo-announcements-notifications`: مدیریت کدهای تخفیف، اطلاعیه‌ها و ارسال پوش نوتیفیکیشن از پنل ادمین.

## دامنه اثر (Impact)

- **وب**: `PromoCodesPage.tsx`، `AnnouncementsPage.tsx`، `NotificationsPage.tsx`
- **سرور**: `AdminPromoRouting.kt`، `AdminAnnouncementRouting.kt`، `AdminNotificationRouting.kt`
