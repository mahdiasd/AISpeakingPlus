# طراحی فنی: بنر هشدار فیلترشکن (ArvanCloud `ar-real-country`)

## ۱. تشخیص در سمت سرور (Ktor + Nginx + ArvanCloud)

1. **هدر ابرآروان:**
   ابرآروان هنگام ارسال درخواست به سرور اصلی، هدر `ar-real-country` را با کد دوحرفی کشور (ISO 3166-1 alpha-2، مانند `IR`، `DE`، `NL`، `US`) اضافه می‌کند.
2. **نکته Nginx:**
   در پیکربندی Nginx باید اطمینان حاصل شود که هدرهای ورودی به Ktor منتقل می‌شوند (به‌طور پیش‌فرض Nginx هدرهای بدون آندرلاین را عبور می‌دهد، اما ثبت صریح یا بررسی آن در `proxy_pass` هنگام استقرار بررسی می‌شود).
3. **قرارداد `ConfigResponseDto`:**
   در فایل `server/src/main/kotlin/ir/speaking/feature/config/dto/ConfigDtos.kt`:
   ```kotlin
   @Serializable
   data class ConfigResponseDto(
       val update: UpdateResponseDto,
       val welcomeMessage: WelcomeMessageResponseDto? = null,
       val tokenAlive: Boolean = true,
       val isNonIranIp: Boolean = false
   )
   ```
4. **منطق تشخیص در `ConfigRouting.kt`:**
   ```kotlin
   val countryHeader = call.request.headers["ar-real-country"]?.trim()
   val isNonIranIp = !countryHeader.isNullOrBlank() && !countryHeader.equals("IR", ignoreCase = true)
   ```
   - اگر هدر وجود نداشته باشد (محیط توسعه لوکال یا درخواست مستقیم بدون CDN)، `isNonIranIp` برابر `false` خواهد بود.
   - مستندات OpenAPI اندپوینت `/api/v2/config` نیز به‌روزرسانی می‌شود.

## ۲. جریان داده در کلاینت وب (`web/`)

1. **مدل Domain و API Client:**
   - فیلد `isNonIranIp?: boolean` در مدل `AppConfig` در `@aispeaking/domain` و DTO/Mapper مربوطه در `@aispeaking/api` اضافه می‌شود.
   - برای سازگاری با کلاینت‌های قدیمی‌تر، پیش‌فرض در نبود فیلد `false` در نظر گرفته می‌شود.
2. **اجرا در سطح ریشه (`App.tsx`):**
   - برای اینکه کاربر چه از مسیر `/` (اسپلش) وارد شود و چه مستقیماً با لینک وارد `/home` یا `/stages` شود بنر را ببیند، بررسی کانفیگ در کامپوننت ریشه (یا هوک مشترک در `App.tsx`) انجام می‌شود.
   - با استفاده از یک `useState<boolean>(false)` برای `isDismissed`:
     - تا زمانی که کاربر دکمه ضربدر (`×`) را نزده و `isNonIranIp === true` باشد، بنر نمایش داده می‌شود.
     - با کلیک روی دکمه ضربدر، `setIsDismissed(true)` صدا زده می‌شود.
     - هیچ مقداری در `localStorage` یا `sessionStorage` ذخیره نمی‌شود تا دقیقاً **تا زمان رفرش صفحه** مخفی بماند.

## ۳. طراحی رابط کاربری بنر (`VpnWarningBanner`)

- **جایگاه و عرض:** نوار تمام‌عرض (`width: 100%`) در بالاترین بخش صفحه (`position: sticky` یا `fixed` در بالای ویوپورت همراه با پشتیبانی از `env(safe-area-inset-top, 0px)`).
- **ارتفاع بسیار کم:**
  - طراحی تک‌خطی و فشرده با ارتفاع حدود `32px` تا `36px` (`min-height: 32px`, `padding: 4px 12px`) و فونت کوچک و خوانا (`12px`).
  - در موبایل اگر متن کمی طولانی شود، با چیدمان `flex` تمیز و بدون بریدگی نمایش داده می‌شود، در حالی که همچنان کمترین ارتفاع ممکن را دارد.
- **چیدمان RTL:**
  - متن هشدار در سمت راست/مرکز و دکمه ضربدر (`×`) در انتهای نوار (سمت چپ در RTL) با `aria-label="بستن هشدار فیلترشکن"` و ناحیه لمسی مناسب بدون افزایش ارتفاع کل نوار.
- **تم و رنگ‌بندی:**
  - رنگ ملایم هشدار (Amber/Warning) هماهنگ با هر دو تم **روشن** و **تاریک** و دارای کنتراست خوانا.
- **متن پیشنهادی پیام:**
  > «به نظر می‌رسد فیلترشکن شما روشن است؛ برای سرعت و کیفیت بهتر، لطفاً آن را خاموش کنید.»
