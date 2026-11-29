# مشخصات رفتاری: اشتراک، کد تخفیف و پرداخت (Subscriptions, Promo & Payments)

## هدف (Purpose)

مدیریت پلن‌های اشتراک، اعتبارسنجی کد تخفیف و تخفیف پویا، پرداخت آنلاین زرین‌پال با بازگشت Deep Link، تایید خرید درون‌برنامه‌ای مارکت‌ها و گیت دسترسی مراحل پولی.

## نیازمندی‌ها (Requirements)

### نیازمندی ۱: پلن‌های اشتراک و اعتبارسنجی کد تخفیف
سرور **باید** لیست پلن‌های فعال را در `GET /api/v2/subscriptions/plans` ارائه دهد و کدهای تخفیف (محاسبه `finalPriceTomans`، `discountAmountTomans`، `bonusDays` و `dynamicDiscountToken`) را در `POST /api/v2/subscriptions/validate-promo` بررسی کند.

#### سناریو: اعمال کد تخفیف معتبر روی یک پلن
- **هنگامی که** کلاینت `promoCode` معتبر و `planId` را به `/api/v2/subscriptions/validate-promo` ارسال کند
- **آن‌گاه** سرور پاسخ `ValidatePromoResponseDto` را شامل قیمت نهایی پس از تخفیف و روزهای هدیه برمی‌گرداند

### نیازمندی ۲: پرداخت زرین‌پال و تایید خرید مارکت‌ها
سرور **باید** تراکنش زرین‌پال را در `POST /api/v2/subscriptions/direct-checkout` آغاز کند، کالبک درگاه را در `GET /api/v2/subscriptions/payment/callback` تایید و به `PaymentResultRoute` ریدایرکت نماید و خریدهای مارکت‌ها را در `POST /api/v2/subscriptions/verify-market-purchase` اعتبارسنجی کند.

#### سناریو: تکمیل کالبک پرداخت زرین‌پال
- **هنگامی که** درگاه زرین‌پال کاربر را با وضعیت معتبر به `/api/v2/subscriptions/payment/callback` بازگرداند
- **آن‌گاه** سرور پرداخت را تایید، اشتراک کاربر را فعال و به صفحه نتیجه پرداخت در اپ هدایت می‌کند

### نیازمندی ۳: گیت دسترسی اشتراک در سرور
سرور **باید** وضعیت اشتراک فعال را با `SubscriptionGate` (`requireSubscription` / `enforceStageAccess`) کنترل کند؛ برای مراحل نیازمند ورود کد `401`، برای مراحل پولی بدون اشتراک کد `402 PaymentRequired` (`SUBSCRIPTION_REQUIRED`) و برای حساب‌های تعلیق‌شده کد `403` برگرداند.

#### سناریو: درخواست مرحله پولی بدون اشتراک فعال
- **هنگامی که** کاربر فاقد اشتراک فعال درخواست دسترسی به یک مرحله پولی را ارسال کند
- **آن‌گاه** سرور پاسخ `402 PaymentRequired` با کد خطای `SUBSCRIPTION_REQUIRED` برمی‌گرداند
