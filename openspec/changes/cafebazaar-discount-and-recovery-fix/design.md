# طراحی فنی: اصلاح ثبت مبلغ کد تخفیف کافه‌بازار و بازیابی خودکار خرید

## ۱. نمای کلی معماری و جریان داده

مشکل فعلی در دو لایه (سرور و کلاینت React) رخ می‌دهد و هر دو لایه بدون نیاز به تغییر کد نیتیو اندروید یا انتشار APK جدید قابل اصلاح هستند:

```mermaid
sequenceDiagram
    actor User as کاربر
    participant UI as PaymentResultRoute / Home
    participant Sync as SubscriptionSyncManager
    participant Bazaar as Poolakey (getActiveSubscriptions)
    participant Server as Ktor (/verify-market-purchase)
    participant DB as PostgreSQL

    Note over UI,Bazaar: سناریوی خطای لحظه‌ای پس از پرداخت در کافه‌بازار
    UI->>Bazaar: 1. استعلام خودکار یا دکمه «بررسی مجدد»
    Bazaar-->>UI: ActiveMarketSubscription (purchaseToken, sku, developerPayload="DEY_98")
    UI->>Server: 2. POST /verify-market-purchase (promoCode = developerPayload)
    Server->>Server: 3. استخراج promoCode از request.promoCode ?? request.developerPayload
    Server->>DB: 4. بررسی تراکنش قبلی + حفظ promoCode در Retry
    Server->>Server: 5. محاسبه finalPriceTomans و تایید توکن با API کافه‌بازار
    Server->>DB: 6. ثبت VERIFIED با مبلغ واقعی + ثبت در promo_code_redemptions
    Server-->>UI: 7. تایید موفق (isSubscriber = true)
    UI->>UI: 8. تبدیل صفحه خطا به حالت موفق و ابطال کش اشتراک
```

---

## ۲. تغییرات سمت سرور (Ktor Backend)

### ۲.۱. استخراج کد تخفیف در `subscriptionRouting.kt`
در فایل `server/src/main/kotlin/ir/speaking/feature/subscription/routing/subscriptionRouting.kt`، در هندلر `POST /api/v2/subscriptions/verify-market-purchase`:
- به‌جای اتکای صرف به `request.promoCode`:
  ```kotlin
  val candidatePromo = request.promoCode?.trim()?.uppercase()?.takeIf { it.isNotEmpty() }
      ?: request.developerPayload?.trim()?.uppercase()?.takeIf { it.isNotEmpty() }
  ```
- اگر `candidatePromo` مقدار داشت، `adminPromoService.validateForUserAndPlan(code = candidatePromo, userId = userId, planId = request.planId)` اجرا می‌شود.
- **نکته مهم درباره `developerPayload` غیرکد-تخفیف:**
  - اگر `candidatePromo` یک کد تخفیف معتبر در دیتابیس نباشد (`validation.isValid == false`)، نباید جلوی تایید خرید را بگیرد؛ فقط `promoValidation` برابر `null` می‌ماند و در صورتی که از `developerPayload` آمده بود، `effectivePromoCode` برابر `null` ذخیره می‌شود تا رشته نامرتبط در ستون `promo_code` ثبت نشود.
- **محاسبه مبلغ واقعی حتی در حالت انقضای کد بین صدور توکن و تایید (`CAFE_BAZAAR`):**
  - یک متد کمکی سبک (یا بررسی در `AdminPromoService`) می‌توان در نظر گرفت که اگر `validation.isValid` به خاطر `isOncePerUser` یا `expiresAt` یا `maxUses` رد شده بود، ولی کد در جدول `promo_codes` وجود دارد و برای پلن انتخابی معتبر است و `market == CAFE_BAZAAR` و کاربر در همان بازه ۳۰ دقیقه‌ای خرید را انجام داده، باز هم بتواند مبلغ تخفیف‌خورده را محاسبه کند — **اما** برای جلوگیری از هرگونه ریسک، در گام اول از `validateForUserAndPlan` استاندارد استفاده می‌کنیم و در صورت نیاز در مرحله بعد می‌توانیم جدول یا بررسی دقیق‌تر روی زمان انقضا اضافه کنیم.
- **جلوگیری از ثبت تکراری در `promo_code_redemptions`:**
  - در حالت Idempotent (وقتی `verifyMarketPurchase` یک تراکنش از قبل `VERIFIED` را برمی‌گرداند)، نباید دوباره `recordRedemption` صدا زده شود! برای این منظور، فیلد `val wasAlreadyVerified: Boolean = false` به `VerifyMarketPurchaseResult` اضافه می‌شود و `recordRedemption` فقط زمانی اجرا می‌شود که `!verifyResult.wasAlreadyVerified`.

### ۲.۲. حفظ `promoCode` و `amountPaidTomans` در Retry (`SubscriptionRepo.kt`)
در فایل `server/src/main/kotlin/ir/speaking/feature/subscription/repository/SubscriptionRepo.kt`:
- در شاخه Retry (`existingStatus == "FAILED" || isStalePending`):
  ```kotlin
  val preservedPromo = params.promoCode ?: existingTx[MarketPaymentTable.promoCode]
  val preservedPayload = params.developerPayload ?: existingTx[MarketPaymentTable.developerPayload]
  val preservedAmount = if (params.promoCode == null && existingTx[MarketPaymentTable.promoCode] != null && existingTx[MarketPaymentTable.amountPaidTomans] > 0L) {
      existingTx[MarketPaymentTable.amountPaidTomans]
  } else {
      params.amountPaidTomans
  }
  ```
- همچنین در شاخه Idempotent (`existingStatus == "VERIFIED"`):
  - `wasAlreadyVerified = true` برگردانده می‌شود تا `recordRedemption` دوباره اجرا نشود.

---

## ۳. تغییرات سمت کلاینت React (قابل انتشار با OTA)

### ۳.۱. ارسال `promoCode` از `developerPayload` در مسیرهای بازیابی
- در `web/apps/client-app/src/billing/CapacitorMarketBillingGateway.ts` (بخش `preflightVerify`):
  - افزودن `promoCode: sub.developerPayload?.trim() || request.promoCode || null`.
- در `web/apps/client-app/src/native/SubscriptionSyncManager.tsx`:
  - افزودن `promoCode: sub.developerPayload?.trim() || null`.

### ۳.۲. بهبود `SubscriptionSyncManager.tsx` برای پشتیبانی از `forceSync` و عدم مسدودسازی توکن‌های ناموفق
- تعریف یک رویداد سفارشی (مثلاً `SUBSCRIPTION_FORCE_SYNC_EVENT = 'aispeaking:force-subscription-sync'`) و تابع کمکی `triggerSubscriptionForceSync()`.
- وقتی این رویداد دریافت شود، `syncSubscription(true)` اجرا می‌شود (Cooldown سی‌ثانیه‌ای نادیده گرفته می‌شود).
- تغییر مدیریت `attemptedTokens` به `blockedTokens`:
  - یک `purchaseToken` فقط وقتی به `blockedTokens` اضافه شود که یا **با موفقیت تایید شده (`verifyRes.ok`)** یا با خطای قطعی **۴۰۹ (`CONFLICT`)** رد شده باشد.
  - اگر خطای شبکه یا خطای موقت سرور (۵xx / Timeout) رخ داد، توکن مسدود نمی‌شود تا در تلاش بعدی (`forceSync` یا `appStateChange`) دوباره قابل تایید باشد.

### ۳.۳. بازیابی خودکار و دستی در صفحه خطای پرداخت (`PaymentResultRoute.tsx` و `PaymentResultScreen.tsx`)
- در `PaymentResultRoute.tsx`:
  - یک state محلی `recoveredResult` و `isCheckingPayment` و `recoveryMessage` اضافه می‌شود.
  - اگر `getDistributionChannel() === 'cafebazaar'` و `params.status === 'failed'` بود:
    1. یک تابع `checkAndRecoverBazaarPayment()` تعریف می‌شود که `MarketBilling.getActiveSubscriptions()` را صدا می‌زند و برای هر اشتراک فعال، `appContainer.verifyMarketPurchaseUseCase.execute(...)` را با `promoCode: sub.developerPayload ?? null` اجرا می‌کند.
    2. در صورت تایید موفق (`ok === true`):
       - `invalidateAfterSubscriptionChange(appQueryClient)` صدا زده می‌شود.
       - `recoveredResult` با وضعیت `success`، `refId: verifyRes.data.transactionId`، `orderId` و `planTitle` پر می‌شود و صفحه بلافاصله به حالت **موفق** تغییر شکل می‌دهد.
    3. هنگام مانت شدن صفحه در حالت `failed` (فقط یک بار)، `checkAndRecoverBazaarPayment()` به‌صورت خودکار اجرا می‌شود (در این مدت یک وضعیت لودینگ کوتاه یا پیام «در حال بررسی وضعیت پرداخت در کافه‌بازار...» نمایش داده می‌شود).
    4. هنگام کلیک کاربر روی دکمه بازگشت به خانه (`onNavigateHome`): قبل از `navigate('/home')`، تابع `triggerSubscriptionForceSync()` صدا زده می‌شود.
- در `web/packages/features/subscription/src/PaymentResultScreen.tsx`:
  - افزودن پراپ‌های اختیاری:
    - `isRecovering?: boolean`
    - `recoveryFeedback?: string | null`
    - `onCheckPaymentStatus?: () => void`
  - اگر `onCheckPaymentStatus` پاس داده شده باشد (فقط در حالت `failed` کانال کافه‌بازار)، دکمه **«بررسی مجدد وضعیت پرداخت»** با وضعیت لودینگ نمایش داده می‌شود.

---

## ۴. استراتژی تست و استقرار

1. **تست سرور:** اجرای `./gradlew :server:test` شامل تست‌های جدید `SubscriptionRoutingTest` برای:
   - تایید کافه‌بازار با `promoCode = null` و `developerPayload = "DEY_98"` و اطمینان از ثبت مبلغ `1,580` تومان و یک رکورد در `promo_code_redemptions`.
   - تایید تکراری (Idempotent) بدون ثبت رکورد تکراری در `promo_code_redemptions`.
   - Retry روی تراکنش `FAILED` بدون پاک شدن `promoCode` قبلی.
2. **تست کلاینت:** اجرای `pnpm test` در `web/` شامل تست‌های:
   - `CapacitorMarketBillingGateway.test.ts` (ارسال `promoCode` در `preflightVerify`).
   - `PaymentResultRoute` / `PaymentResultScreen` (تبدیل خودکار و دستی حالت خطا به موفق و اجرای `triggerSubscriptionForceSync` هنگام برگشت به خانه).
   - `SubscriptionSyncManager` (عدم مسدودسازی توکن در خطای شبکه و واکنش به `forceSync`).
3. **استقرار:**
   - دیپلوی بک‌اند روی سرور (بلافاصله مشکل مبلغ تخفیف حتی برای APKهای قدیمی حل می‌شود).
   - انتشار آپدیت وب/OTA برای کلاینت کافه‌بازار (بدون نیاز به آپلود APK جدید در پیشخان کافه‌بازار).
