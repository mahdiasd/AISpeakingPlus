# پروپوزال: مستندسازی اعلان‌ها (Push Notifications)

## چرا (Why)

ثبت توکن دستگاه (Android و Web Push) و عضویت در تاپیک‌های Firebase Cloud Messaging در سرور و کلاینت پیاده‌سازی شده است و باید به عنوان Spec رسمی ثبت شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **ثبت توکن دستگاه (`POST /api/v1/notifications/register-token` و `/api/v2/config`)**: ذخیره یا به‌روزرسانی توکن در `DeviceTokensTable` (با `userId`، `platform`، `topic`، `deviceName`، `appVersion`) و عضویت در تاپیک `AISpeakingPublic`.
- **پشتیبانی وب پوش (`admin-web/src/utils/firebasePush.ts`)**: دریافت مجوز نوتیفیکیشن مرورگر و ثبت توکن وب.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `14-push-notifications`: ثبت توکن FCM دستگاه و وب، ذخیره در دیتابیس و عضویت در تاپیک.

## دامنه اثر (Impact)

- **کلاینت / وب**: `admin-web/src/utils/firebasePush.ts`، اندپوینت کانفیگ در کلاینت
- **سرور**: `DeviceTokenService.kt`، `DeviceTokensTable.kt`، `AdminNotificationRouting.kt`
