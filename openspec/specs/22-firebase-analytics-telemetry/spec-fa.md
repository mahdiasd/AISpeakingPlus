# مشخصات رفتاری: آنالیتیکس و گزارش خطای فایربیس (Firebase Analytics & Telemetry)

## هدف (Purpose)

تعیین قرارداد یکپارچه برای ارسال ایونت‌های رفتاری، بازدید صفحات (`screen_view`)، شناسه و ویژگی‌های کاربر (`User Properties`) و گزارش کرش و خطاها در پروژه Firebase (`aispeaking-132a3`) روی کلاینت **وب / PWA** (`web/apps/client-app`) و اپلیکیشن **اندروید Capacitor** (کافه‌بازار / مایکت).

## نیازمندی‌ها (Requirements)

### نیازمندی ۱: معماری یکپارچه تله‌متری (وب و اندروید Capacitor)

کلاینت **باید** تمام داده‌های آنالیتیکس و خطاها را از طریق یک لایه‌ی واحد در `web/apps/client-app/src/telemetry/telemetry.ts` به پروژه فایربیس `aispeaking-132a3` ارسال کند.

- **وب / PWA (`distribution_channel = web`)**: از `firebase/app` و `firebase/analytics` با ایمپورت داینامیک و غیرمسدودکننده (Lazy) و شناسه اندازه‌گیری `G-HDL6NK4RVB` (قابل تغییر با `VITE_FIREBASE_MEASUREMENT_ID`) استفاده می‌کند. در صورت عدم پشتیبانی مرورگر یا مسدود بودن CDN، باید بدون خطا و بدون کند کردن استارتاپ صرف‌نظر شود.
- **اندروید Capacitor (`distribution_channel = cafebazaar | myket`)**: تمام ایونت‌ها، بازدید صفحات، شناسه کاربر، ویژگی‌های کاربر، breadcrumbها و خطاها را از طریق پلاگین نیتیو `FirebaseTelemetryPlugin` به `FirebaseAnalytics` و `FirebaseCrashlytics` بومی اندروید می‌فرستد.
- **اصل معماری تمیز (Clean Architecture)**: پکیج‌های فیچر (`web/packages/features/*`) **نباید** هیچ ایمپورت مستقیمی از SDK فایربیس داشته باشند؛ آن‌ها صرفاً هوک اختیاری `onAnalyticsEvent` را صدا می‌زنند و اتصال به `telemetry.ts` فقط در لایه‌ی route/app (`web/apps/client-app/src/routes/*`) انجام می‌شود.
- **ضمانت عدم اختلال (Fire-and-Forget)**: توابع تله‌متری **نباید** هیچ‌وقت exception پرتاب کنند، Promise ردشده‌ی مدیریت‌نشده بسازند یا ناوبری/رندر کاربر را متوقف کنند.
- **محدودیت‌های استاندارد GA4**:
  - نام ایونت و کلید پارامترها باید `snake_case` و شامل `[a-z0-9_]` با حداکثر **۴۰ کاراکتر** باشند.
  - مقادیر رشته‌ای پارامترها حداکثر **۱۰۰ کاراکتر** باشند.
  - هر ایونت حداکثر **۲۵ پارامتر** داشته باشد.

#### سناریو: ارسال ایونت در وب وقتی فایربیس مسدود است
- **هنگامی که** کاربر عملیاتی را در وب انجام دهد و CDN فایربیس مسدود یا غیرقابل دسترس باشد
- **آن‌گاه** درخواست تله‌متری بی‌صدا نادیده گرفته می‌شود و هیچ خطایی در تجربه کاربری یا ناوبری ایجاد نمی‌شود

#### سناریو: ارسال ایونت در اندروید Capacitor
- **هنگامی که** کاربر عملیاتی را در نسخه کافه‌بازار یا مایکت انجام دهد
- **آن‌گاه** ایونت از طریق `FirebaseTelemetryPlugin` به `FirebaseAnalytics` نیتیو اندروید ارسال می‌شود (و نه SDK وب)

---

### نیازمندی ۲: شناسه کاربر و ویژگی‌های کاربر (User Identity & User Properties)

کلاینت **باید** فقط برای کاربران لاگین‌شده شناسه غیرحساس سرور (`userId`) را ثبت کند و ویژگی‌های کاربر زیر را هم‌زمان روی Analytics وب و Analytics + Crashlytics اندروید همگام نگه دارد.

> [!IMPORTANT]
> پلاگین نیتیو `FirebaseTelemetryPlugin` در اندروید **باید** متد `setUserProperty(name, value)` را اضافه کند تا تمام ویژگی‌های کاربر علاوه بر Custom Keyهای Crashlytics، در **Firebase Analytics نیتیو اندروید** هم ثبت شوند.

#### قوانین شناسه کاربر (`userId`)
- پس از `login`، `sign_up` یا بازیابی نشست معتبر، `setTelemetryUserId(userId)` صدا زده می‌شود.
- هنگام `logout` یا انقضای نشست (`401`)، `setTelemetryUserId(null)` صدا زده می‌شود.
- برای کاربران مهمان (Guest) هیچ `userId` ثبت نمی‌شود.

#### فهرست ویژگی‌های کاربر (User Properties)

| نام ویژگی | مقادیر مجاز / نوع | زمان به‌روزرسانی | توضیحات |
| :--- | :--- | :--- | :--- |
| `platform` | `web` \| `android` | هنگام اجرای اپ | تفکیک وب/PWA از اندروید Capacitor |
| `distribution_channel` | `web` \| `cafebazaar` \| `myket` | هنگام اجرای اپ | از `getDistributionChannel()` |
| `is_pwa` | `true` \| `false` | هنگام اجرای اپ | بررسی حالت standalone در وب؛ در اندروید `false` |
| `auth_state` | `guest` \| `authenticated` | استارت، ورود، ثبت‌نام، خروج، 401 | تفکیک کاربران مهمان و عضو |
| `access_tier` | `GUEST` \| `FREE` \| `PREMIUM` | استارت، ورود، بارگذاری پروفایل، خرید | هم‌راستا با `11-profile-settings` |
| `language_level` | `A1` \| `A2` \| `B1` \| `B2` \| `C1` \| `C2` | بارگذاری پروفایل، نتیجه تعیین سطح، تغییر سطح | هم‌راستا با `11-profile-settings` |
| `total_stars` | عدد صحیح | بارگذاری پروفایل، اتمام مرحله | هم‌راستا با `11-profile-settings` |
| `theme_mode` | `light` \| `dark` \| `system` | استارت، تغییر تم | بررسی خطاها و رفتار به تفکیک تم |

#### سناریو: به‌روزرسانی ویژگی‌ها پس از بارگذاری پروفایل
- **هنگامی که** پروفایل کاربر احرازشده بارگذاری شود
- **آن‌گاه** کلاینت `setTelemetryUserId(profile.id)` را صدا زده و ویژگی‌های `auth_state`، `access_tier`، `language_level` و `total_stars` را به‌روزرسانی می‌کند

#### سناریو: پاک‌سازی شناسه هنگام خروج
- **هنگامی که** کاربر خارج شود یا خطای انقضای نشست (`401`) رخ دهد
- **آن‌گاه** کلاینت `setTelemetryUserId(null)` را اجرا کرده و `auth_state = guest` و `access_tier = GUEST` تنظیم می‌کند

---

### نیازمندی ۳: ردیابی خودکار بازدید صفحات (`screen_view`)

کلاینت **باید** در هر تغییر مسیر (از طریق `RouteTelemetryTracker`) یک ایونت `screen_view` ارسال کند و از ارسال تکراری برای یک `pathname` جلوگیری نماید.

#### نگاشت استاندارد نام صفحات

| مسیر (Route) | `screen_name` / `screen_class` |
| :--- | :--- |
| `/` | `splash` |
| `/intro` | `intro` |
| `/login` | `login` |
| `/home`, `/main` | `home` |
| `/stages` | `stages` |
| `/leaderboard` | `leaderboard` |
| `/profile` | `profile` |
| `/subscription` | `subscription` |
| `/payment-result` | `payment_result` |
| `/placement-test` | `placement_test` |
| `/leitner` | `leitner` |
| `/chat`, `/chat/:stageId` | `chat` |

#### پارامترهای الزامی `screen_view`

| پارامتر | نوع | توضیح |
| :--- | :--- | :--- |
| `screen_name` | `string` | نام استاندارد صفحه از جدول بالا |
| `screen_class` | `string` | همان نام استاندارد (الزامی در فایربیس) |
| `page_path` | `string` | مسیر نرمال‌شده (بدون کوئری‌استرینگ حساس) |
| `distribution_channel` | `string` | `web` \| `cafebazaar` \| `myket` |
| `platform` | `string` | `web` \| `android` |

در اندروید Capacitor هر `screen_view` باید Custom Keyهای `current_screen` و `current_path` را در Crashlytics هم به‌روزرسانی کند و یک breadcrumb با قالب `screen_view: <screen_name> (<page_path>)` ثبت نماید.

#### سناریو: جابه‌جایی از صفحه اصلی به چت
- **هنگامی که** کاربر از `/home` وارد `/chat/stage-12` شود
- **آن‌گاه** یک ایونت `screen_view` با `screen_name = chat`، `screen_class = chat`، `page_path = /chat/stage-12`، `distribution_channel` و `platform` ارسال می‌شود

---

### نیازمندی ۴: فهرست کامل ایونت‌های رفتاری (Event Taxonomy)

کلاینت **باید** ایونت‌های زیر را با نام‌گذاری یکدست در بخش‌های مختلف محصول ارسال کند:

#### الف) چرخه عمر، آنبوردینگ و PWA

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `app_open` | باز شدن اپ (یک بار در هر نشست) | `platform`, `distribution_channel`, `is_pwa`, `auth_state` |
| `intro_started` | شروع ویدیوی معرفی | `replay` (`boolean`) |
| `intro_completed` | پایان کامل ویدیوی معرفی | `duration_sec` (`number`) |
| `intro_skipped` | زدن دکمه رد کردن ویدیو | `elapsed_sec` (`number`) |
| `announcement_viewed` | نمایش اطلاعیه فعال | `announcement_id` (`string`) |
| `announcement_dismissed` | بستن اطلاعیه | `announcement_id` (`string`), `dont_show_again` (`boolean`) |
| `pwa_install_prompt_shown` | نمایش پیشنهاد نصب PWA | `platform` |
| `pwa_install_accepted` | پذیرش نصب PWA | `platform` |
| `pwa_install_dismissed` | رد کردن نصب PWA | `platform` |

#### ب) احراز هویت و تبدیل کاربر مهمان

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `otp_requested` | ارسال شماره برای دریافت کد تایید | `is_resend` (`boolean`) |
| `otp_failed` | خطا در تایید کد OTP | `reason` (`invalid_code` \| `expired` \| `rate_limited` \| `network`) |
| `login` | ورود موفق کاربر قدیمی | `method` (`otp`), `platform`, `distribution_channel`, `access_tier`, `user_level` |
| `sign_up` | ثبت‌نام موفق کاربر جدید | `method` (`otp`), `platform`, `distribution_channel`, `user_level` |
| `guest_continue` | ورود به حالت مهمان | `platform`, `distribution_channel` |
| `guest_register_sheet_opened` | باز شدن شیت ثبت‌نام درجا برای مهمان | `source_screen` (`string`) |
| `logout` | خروج از حساب کاربری | `platform` |

#### پ) مسیر یادگیری، مراحل و رتبه‌بندی

هم‌راستا با `06-stage-list`:

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `stage_briefing_opened` | باز شدن دیالوگ معرفی مرحله از صفحه اصلی | `stage_id`, `stage_order`, `lock_status` |
| `stage_opened` | ورود به مرحله باز | `stage_id`, `stage_order`, `user_level`, `access_tier`, `source` (`home` \| `stages_list` \| `deep_link`) |
| `stage_locked_click` | کلیک روی مرحله قفل | `stage_id`, `stage_order`, `lock_status` (`auth_required` \| `subscription_required` \| `prerequisite`) |
| `journey_subscription_cta_clicked` | کلیک روی دکمه/بنر اشتراک در صفحه اصلی | `source` (`home_header` \| `home_banner` \| `locked_stage`) |
| `leaderboard_opened` | بارگذاری یا رفرش رتبه‌بندی | `source` (`route` \| `home_sheet`), `is_refresh` (`boolean`) |

#### ت) چرخه اصلی یادگیری (چت، STT، TTS و دیکشنری)

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `chat_session_started` | شروع نشست چت یک مرحله | `stage_id`, `stage_order`, `input_mode` (`voice` \| `text`) |
| `chat_message_sent` | ارسال پیام توسط کاربر در چت | `stage_id`, `input_mode` (`voice` \| `text`), `turn_index` (`number`) |
| `hint_requested` | درخواست راهنما (Hint) | `stage_id`, `turn_index` (`number`) |
| `chat_translation_toggled` | روشن/خاموش کردن ترجمه پیام‌ها | `stage_id`, `enabled` (`boolean`) |
| `stage_completed` | پایان مکالمه و دریافت ارزیابی | `stage_id`, `score`, `stars`, `turns_count`, `hints_used`, `passed` (`boolean`) |
| `chat_abandoned` | خروج از چت فعال پیش از اتمام | `stage_id`, `turns_count` |
| `stt_recording_started` | شروع ضبط صدا | `stage_id`, `stt_engine` (`native` \| `websocket` \| `http`) |
| `stt_recording_completed` | پایان ضبط و دریافت متن | `stage_id`, `stt_engine`, `duration_ms` (`number`) |
| `stt_fallback_triggered` | جابه‌جایی خودکار موتور STT به حالت جایگزین | `stage_id`, `fallback_reason` |
| `stt_failed` | شکست کامل تبدیل گفتار به متن | `stage_id`, `stt_engine`, `error_code` |
| `tts_playback_started` | شروع پخش صوت پیام یا کلمه | `source` (`chat_message` \| `dictionary` \| `leitner`), `voice_id` (اختیاری) |
| `tts_playback_failed` | خطا در پخش صوت | `source`, `error_code` |
| `dictionary_word_opened` | باز کردن جزئیات یک کلمه در دیکشنری | `stage_id` (اختیاری), `source` (`chat` \| `leitner`) |

#### ث) آزمون تعیین سطح (Placement Test)

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `placement_started` | شروع آزمون تعیین سطح | `source` (`home` \| `profile` \| `onboarding`) |
| `placement_completed` | دریافت نتیجه ارزیابی آزمون | `recommended_level`, `answered_count`, `total_questions`, `score` |
| `placement_abandoned` | خروج از آزمون قبل از پایان | `answered_count`, `total_questions` |

#### ج) جعبه لایتنر (Leitner Box)

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `leitner_opened` | باز شدن صفحه لایتنر | `due_count` (اختیاری), `total_cards` (اختیاری) |
| `leitner_card_added` | افزودن کارت جدید به لایتنر | `source` (`dictionary` \| `manual`) |
| `leitner_review_started` | شروع جلسه مرور روزانه | `count` (`number`) |
| `leitner_review_completed` | پایان جلسه مرور | `reviewed_count`, `correct_count`, `duration_sec` |
| `leitner_reminder_saved` | ذخیره تنظیمات یادآور روزانه | `enabled` (`boolean`), `hour` (`number`) |

#### چ) اشتراک، کد تخفیف و پرداخت

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `subscription_plans_viewed` | نمایش پلن‌های اشتراک | `source` (`home` \| `profile` \| `locked_stage` \| `route`), `market` (`zarinpal` \| `cafebazaar` \| `myket`) |
| `promo_code_applied` | تلاش برای اعمال کد تخفیف | `success` (`boolean`), `discount_percent` (اختیاری) |
| `subscription_purchase_started` | شروع فرآیند پرداخت | `plan_id`, `market`, `value` (`number`), `currency` (`IRR`) |
| `subscription_purchase_success` | تایید نهایی خرید در سرور | `plan_id`, `market`, `value`, `currency`, `promo_applied` (`boolean`) |
| `purchase` | ایونت استاندارد درآمد GA4 (هم‌زمان با `subscription_purchase_success`) | `transaction_id`, `value`, `currency` (`IRR`), `item_id` (`plan_id`) |
| `subscription_purchase_failed` | لغو یا شکست پرداخت/تایید | `plan_id`, `market`, `error` (`cancelled` \| `verify_failed` \| `network` \| `billing_unavailable`) |

#### ح) پروفایل، تنظیمات و اعلان‌ها

| نام ایونت | زمان ارسال | پارامترها |
| :--- | :--- | :--- |
| `user_level_changed` | تغییر دستی سطح زبان توسط کاربر | `new_level`, `previous_level` |
| `theme_changed` | تغییر تم ظاهری | `theme` (`light` \| `dark` \| `system`) |
| `profile_updated` | ذخیره نام نمایشی یا آواتار | `changed_fields` (`nickname` \| `avatar` \| `both`) |
| `notification_permission_result` | نتیجه درخواست مجوز نوتیفیکیشن | `status` (`granted` \| `denied` \| `default`), `platform` |
| `notification_opened` | باز کردن اپ از طریق نوتیفیکیشن | `type` (`fcm` \| `leitner_reminder`), `target_screen` (اختیاری) |

---

### نیازمندی ۵: ثبت کرش‌ها و خطاها (Crashlytics & Web Exceptions)

کلاینت **باید** خطاهای مدیریت‌نشده را به صورت خودکار و خطاهای بحرانی عملیاتی را به صورت ساختاریافته گزارش کند.

- **ثبت خودکار**:
  - کرش‌های نیتیو اندروید (خودکار توسط `firebase-crashlytics`).
  - `window.error` با `source = window_error` و `fatal = true`.
  - `unhandledrejection` با `source = unhandled_rejection` و `fatal = false`.
  - خطاهای رندر React در `AppErrorBoundary` با `source = react_error_boundary`، `fatal = true` و همراه با `componentStack`.
- **خطاهای ساختاریافته غیرکشنده (Non-Fatal)** (از طریق `recordError`):
  - `api_5xx`: خطاهای غیرمنتظره سرور (`HTTP >= 500`) — به استثنای پاسخ‌های عادی تجاری مثل `401`، `402` و `404`.
  - `ws_stt_disconnect`: قطع غیرمنتظره WebSocket STT حین ضبط صدا.
  - `payment_verify_error`: شکست تایید پرداخت در سرور پس از بازگشت از درگاه یا مارکت.
  - `audio_decode_error`: خطای غیرقابل بازیابی در رمزگشایی یا پخش صوت TTS/STT.
- **جلوگیری از تکرار و محدودیت حجم**:
  - خطاهای تکراری با امضای یکسان (`source:screen_name:message`) در بازه **۲۰۰۰ میلی‌ثانیه** نادیده گرفته می‌شوند.
  - طول `message` حداکثر **۳۰۰** کاراکتر، `stack` حداکثر **۲۰۰۰** کاراکتر و `exception.description` در وب حداکثر **۱۰۰** کاراکتر است.
- **Breadcrumbها (Crashlytics اندروید)**:
  - تابع `logBreadcrumb` تغییر صفحات و مراحل کلیدی (ورود، شروع مرحله، شروع پرداخت، fallback صدا) را برای فهم بهتر علت کرش ثبت می‌کند.

#### سناریو: کرش رندر React در اندروید Capacitor
- **هنگامی که** یک کامپوننت داخل `AppErrorBoundary` در اندروید خطا پرتاب کند
- **آن‌گاه** `FirebaseTelemetryPlugin.recordException` مقادیر `error_source = react_error_boundary`، `error_fatal = true` و `current_screen` را ثبت و یک `JsRuntimeException` با `componentStack` در Crashlytics ذخیره می‌کند

#### سناریو: حذف خطای تکراری در بازه کوتاه
- **هنگامی که** یک خطا با امضای یکسان دو بار در کمتر از `2000ms` روی یک صفحه رخ دهد
- **آن‌گاه** فقط رخداد اول به فایربیس ارسال می‌شود

---

### نیازمندی ۶: حریم خصوصی و جلوگیری از ارسال داده‌های حساس (PII)

در هیچ ایونت، پارامتر، ویژگی کاربر یا Custom Key **نباید** داده‌های حساس یا هویتی ذخیره شوند:

- **موارد اکیداً ممنوع**: شماره موبایل، کد OTP، توکن‌های JWT/Refresh، توکن پوش FCM، رمز عبور، ایمیل، نام واقعی کامل، متن خام پیام‌های چت کاربر، دیتای صوتی خام و خروجی خام STT.
- مقدار `page_path` در `screen_view` و `exception` **باید** بدون کوئری‌استرینگ‌های حساس (مثل `Authority` زرین‌پال) ثبت شود.

#### سناریو: پاک‌سازی پارامترها پیش از ارسال
- **هنگامی که** هر مسیر یا ایونتی `logEvent` یا `logScreenView` را فراخوانی کند
- **آن‌گاه** فقط شناسه‌های مجاز و غیرحساس (مثل `userId` سرور، `stage_id`، `plan_id` و `screen_name`) به فایربیس ارسال می‌شوند
