# پروپوزال: مستندسازی مدیریت کاربران و اشتراک‌ها (Admin Users & Subscriptions)

## چرا (Why)

امکانات جستجو و مشاهده لیست کاربران، بررسی جزئیات، تعلیق یا فعال‌سازی حساب و اعطا یا لغو دستی اشتراک در پنل ادمین پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **مدیریت کاربران (`/api/admin/users`، `/{userId}`، `/{userId}/status`، `UsersPage.tsx`)**: لیست و جستجوی کاربران، مشاهده جزئیات در `UserDetailModal` و تغییر وضعیت با ثبت در لاگ ممیزی.
- **مدیریت اشتراک‌ها (`/api/admin/users/{userId}/subscriptions`، `/grant`، `/api/admin/subscriptions/{id}/cancel`)**: مشاهده سوابق اشتراک، اعطای اشتراک دستی در `GrantSubscriptionModal` و لغو اشتراک با ثبت در لاگ ممیزی.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `16-admin-users-subscriptions`: مدیریت کاربران، تغییر وضعیت تعلیق/فعال و اعطا یا لغو اشتراک توسط ادمین.

## دامنه اثر (Impact)

- **وب**: `UsersPage.tsx`، `UserDetailModal.tsx`، `GrantSubscriptionModal.tsx`
- **سرور**: `server/.../feature/admin/user/`، `server/.../feature/admin/subscription/`
