# پروپوزال: مستندسازی اشتراک، کد تخفیف و پرداخت (Subscriptions, Promo & Payments)

## چرا (Why)

سیستم پلن‌های اشتراک، اعتبارسنجی کد تخفیف و تخفیف پویا، پرداخت آنلاین زرین‌پال با بازگشت Deep Link، پرداخت درون‌برنامه‌ای مارکت‌ها و گیت دسترسی مراحل در کلاینت و سرور پیاده‌سازی شده و نیازمند ثبت رسمی در OpenSpec است.

## چه چیزهایی مستند می‌شود (What Changes)

- **پلن‌ها و کد تخفیف (`/api/v2/subscriptions/plans`، `/validate-promo`)**: نمایش پلن‌ها، اعمال تخفیف درصدی/مبلغی، روزهای هدیه (`bonusDays`) و توکن تخفیف پویا.
- **پرداخت و تایید (`/direct-checkout`، `/payment/callback`، `/verify-market-purchase`، `/status`)**: ایجاد تراکنش زرین‌پال، بازگشت به `PaymentResultRoute`، تایید خرید مارکت‌ها و دریافت وضعیت اشتراک.
- **گیت اشتراک (`SubscriptionGate.kt`)**: مسدودسازی مراحل پولی با کد `402 PaymentRequired` و کاربران تعلیق‌شده با `403 Forbidden`.

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `13-subscriptions-payments`: پلن‌های اشتراک، کد تخفیف و تخفیف پویا، پرداخت زرین‌پال و مارکت‌ها، و گیت دسترسی.

## دامنه اثر (Impact)

- **کلاینت**: `feature/subscription/`، `navigation/AppDeepLinkManager.kt`
- **سرور**: `server/.../feature/subscription/` (`subscriptionRouting.kt`, `SubscriptionGate.kt`, `ZarinPalService.kt`, `MarketVerificationService.kt`)
