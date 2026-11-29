# مشخصات رفتاری: اعلان‌ها (Push Notifications)

## هدف (Purpose)

ثبت توکن‌های پوش نوتیفیکیشن دستگاه (FCM و Web Push)، ذخیره در جدول `DeviceTokensTable` و عضویت خودکار در تاپیک‌های اطلاع‌رسانی.

## نیازمندی‌ها (Requirements)

### نیازمندی ۱: ثبت توکن پوش دستگاه و وب
سرور **باید** ثبت توکن را در `POST /api/v1/notifications/register-token` (و به‌صورت اختیاری در `/api/v2/config`) بپذیرد، توکن‌های خالی را رد کند و توکن معتبر را همراه با `userId`، `platform`، `topic`، `deviceName` و `appVersion` در `DeviceTokensTable` ذخیره یا به‌روزرسانی نماید.

#### سناریو: ثبت توکن FCM جدید دستگاه
- **هنگامی که** کلاینت توکن غیرخالی را به `POST /api/v1/notifications/register-token` ارسال کند
- **آن‌گاه** سرور توکن را در `DeviceTokensTable` ذخیره کرده و در تاپیک فایربیس (پیش‌فرض `AISpeakingPublic`) عضو می‌کند
