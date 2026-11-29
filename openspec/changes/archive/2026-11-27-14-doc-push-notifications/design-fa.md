# طراحی فنی: اعلان‌ها (Push Notifications)

## سرور (`DeviceTokenService` و `AdminNotificationRouting`)
- اندپوینت `POST /api/v1/notifications/register-token` درخواست `RegisterTokenRequest` را به `DeviceTokenService.registerOrUpdateToken` ارسال می‌کند.
- `DeviceTokenService` رکورد توکن را در `DeviceTokensTable` درج یا به‌روزرسانی کرده و توکن را در تاپیک پیش‌فرض `AISpeakingPublic` فایربیس عضو می‌کند.
