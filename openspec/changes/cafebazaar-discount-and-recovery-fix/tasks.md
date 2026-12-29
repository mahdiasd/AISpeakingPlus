# لیست تسک‌ها: اصلاح ثبت مبلغ کد تخفیف کافه‌بازار و بازیابی خودکار خرید

## ۱. بک‌اند (Ktor Server)
- [x] **۱.۱.** در `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt`، در endpoint `POST /api/v2/subscriptions/verify-market-purchase`، استخراج `promoCode` را به‌گونه‌ای اصلاح کن که در صورت خالی بودن `request.promoCode`، از `request.developerPayload` به‌عنوان fallback استفاده کند و در صورت نامعتبر بودن، بدون خطا صرف‌نظر کند.
- [x] **۱.۲.** در `server/src/main/kotlin/ir/speaking/feature/subscription/repository/SubscriptionRepo.kt`:
  - فیلد `wasAlreadyVerified: Boolean = false` را به `VerifyMarketPurchaseResult` اضافه کن تا در حالت Idempotent، مصرف کد تخفیف (`recordRedemption`) دوباره ثبت نشود.
  - در شاخه Retry روی تراکنش‌های `FAILED` یا `PENDING` قدیمی، مقادیر قبلی `promoCode`، `developerPayload` و `amountPaidTomans` را در صورت خالی بودن پارامتر جدید حفظ کن.
- [x] **۱.۳.** تست‌های واحد و یکپارچه در `server/src/test/kotlin/ir/speaking/feature/subscription/SubscriptionRoutingTest.kt` اضافه کن:
  - تایید کافه‌بازار با `promoCode = null` و `developerPayload = "DEY_98"` ← ثبت مبلغ با تخفیف و یک رکورد در `promo_code_redemptions`.
  - تایید مجدد همان توکن (`VERIFIED`) ← عدم ثبت رکورد تکراری در `promo_code_redemptions`.
  - Retry روی تراکنش `FAILED` بدون ارسال `promoCode` ← حفظ `promoCode` و مبلغ با تخفیف قبلی.
  - تایید کافه‌بازار با `developerPayload` غیرکد-تخفیف ← تایید موفق با مبلغ پایه پلن.

## ۲. کلاینت React و پکیج اشتراک (قابل انتشار با OTA)
- [x] **۲.۱.** در `web/apps/client-app/src/billing/CapacitorMarketBillingGateway.ts`، در بلوک `preflightVerify`، فیلد `promoCode: sub.developerPayload?.trim() || request.promoCode || null` را به `verifyMarketPurchaseUseCase.execute` ارسال کن.
- [x] **۲.۲.** در `web/apps/client-app/src/native/SubscriptionSyncManager.tsx`:
  - فیلد `promoCode: sub.developerPayload?.trim() || null` را در فراخوانی `verifyMarketPurchaseUseCase.execute` اضافه کن.
  - رویداد `SUBSCRIPTION_FORCE_SYNC_EVENT` و تابع `triggerSubscriptionForceSync()` را پیاده‌سازی کن تا بدون محدودیت Cooldown سی‌ثانیه‌ای استعلام اجرا شود.
  - مدیریت `attemptedTokens` را به `blockedTokens` تغییر بده تا فقط توکن‌های تاییدشده یا دارای خطای `409 Conflict` مسدود شوند و خطاهای موقت شبکه قابل تلاش مجدد باشند.
- [x] **۲.۳.** در `web/packages/features/subscription/src/PaymentResultScreen.tsx`، پراپ‌های اختیاری `isRecovering`، `recoveryFeedback` و `onCheckPaymentStatus` را اضافه کن و در حالت خطا دکمه «بررسی مجدد وضعیت پرداخت» را نمایش بده.
- [x] **۲.۴.** در `web/apps/client-app/src/routes/PaymentResultRoute.tsx`:
  - برای کانال `cafebazaar` و وضعیت `failed`، یک استعلام خودکار اولیه و دکمه بررسی مجدد (`MarketBilling.getActiveSubscriptions()` + `verifyMarketPurchaseUseCase`) اضافه کن که در صورت تایید موفق، صفحه را مستقیم به حالت `success` تغییر دهد و کش اشتراک را ابطال کند.
  - هنگام کلیک روی دکمه بازگشت به خانه (`onNavigateHome`) از حالت خطا، تابع `triggerSubscriptionForceSync()` را فراخوانی کن.

## ۳. تست و اعتبارسنجی نهایی
- [x] **۳.۱.** تست‌های کلاینت (`CapacitorMarketBillingGateway.test.ts`، تست `PaymentResultScreen` / `PaymentResultRoute` و `SubscriptionSyncManager`) را اضافه و اجرا کن.
- [x] **۳.۲.** بیلد و تست‌های سرور (`./gradlew :server:test`) و کلاینت (`pnpm test` و `pnpm build`) را با موفقیت اجرا کن.
- [x] **۳.۳.** (اختیاری پس از تایید) اصلاح دستی رکورد تستی `7b25fa18-bc22-409d-a7d9-2db29711efe2` در دیتابیس برای هماهنگی با مبلغ واقعی (`1,580` تومان و `DEY_98`).
