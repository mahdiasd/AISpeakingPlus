# طراحی فنی: اشتراک، کد تخفیف و پرداخت

## سرور (`feature/subscription`)
- `subscriptionRouting` مسیرهای `/plans`، `/validate-promo`، `/payment/callback` را برای عموم و مسیرهای `/status`، `/subscribe`، `/verify-market-purchase`، `/direct-checkout` را با احراز هویت JWT ارائه می‌دهد.
- `ZarinPalService` پرداخت مستقیم زرین‌پال و کالبک را مدیریت می‌کند، `MarketVerificationService` خریدهای مارکتی را تایید می‌کند و `SubscriptionGate` دسترسی مراحل را کنترل می‌نماید.
