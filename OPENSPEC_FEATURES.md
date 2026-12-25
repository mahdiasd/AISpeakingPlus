# AISpeakingPlus — لیست فیچرهای پروژه برای OpenSpec

---

## ۱. زیرساخت و قوانین پایه
- [x] **معماری و قراردادهای مشترک (Core Architecture)** (`openspec/specs/01-core-architecture/spec.md`)
  - استاندارد معماری کلاینت (Clean Architecture، ساختار MVI، مدیریت خطاها، RTL و دکمه بازگشت)
  - استاندارد بک‌اند (Ktor، هندلینگ خطا، JWT، WebSocket، مستندسازی OpenAPI و قوانین دیتابیس)
  - ناوبری و Deep Link بین صفحات در همه پلتفرم‌ها (Android، iOS، Web، Desktop)

- [x] **آنالیتیکس و گزارش خطای فایربیس (Firebase Analytics & Telemetry)** (`openspec/specs/22-firebase-analytics-telemetry/spec.md` | `spec-fa.md`)
  - ردیابی خودکار `screen_view` و کاتالوگ کامل ایونت‌های رفتاری و درآمدی در وب/PWA و اندروید Capacitor
  - همگام‌سازی `userId`، ویژگی‌های کاربر (`User Properties`) و ثبت کرش/خطا در Crashlytics و Analytics
  - قواعد پاک‌سازی GA4، جلوگیری از تکرار خطاها و منع ارسال داده‌های حساس (PII)

---

## ۲. فیچرهای کاربر (اپلیکیشن)

- [x] **اسپلش، کانفیگ اولیه و اطلاعیه‌ها (Splash, Config & Announcements)** (`openspec/specs/02-splash-config-announcements/spec.md`)
  - بررسی سلامت سرور و دریافت تنظیمات اولیه هنگام ورود
  - نمایش اطلاعیه فعال (Announcement) با امکان بستن و ذخیره عدم نمایش مجدد
  - نمایش راهنماهای اولیه (Onboarding / Guide)

- [x] **ویدیو و صفحه معرفی (Intro Video & Briefing)** (`openspec/specs/03-intro/spec.md`)
  - نمایش صفحه مینیمال داستان بازی (تهران تا لندن) برای کاربران جدید و بازپخش از پروفایل
  - پخش تمام‌صفحه ویدیو در اندروید و وب (همراه با مدیریت Autoplay مرورگر و دکمه رد کردن)
  - ذخیره وضعیت مشاهده (`has_seen_intro_video`) و هدایت به صفحه اصلی یا بازگشت به صفحه قبلی

- [x] **احراز هویت و حالت مهمان (Auth & Guest Session)** (`openspec/specs/04-auth-guest-session/spec.md`)
  - ورود با شماره موبایل و تایید کد OTP (به همراه مدیریت توکن JWT)
  - استفاده مهمان (Guest Mode) و ذخیره پیشرفت محلی
  - همگام‌سازی پیشرفت مهمان با اکانت اصلی

- [x] **صفحه اصلی مسیر یادگیری (Home)** (`openspec/specs/05-home/spec.md`)
  - دریافت سبک پنجره ۳ تایی مرحله فعال + ۲ مرحله بعدی (`GET /api/v2/stages/home?lookahead=2`) و پروموشن محلی پس از اتمام مرحله
  - نمایش تمام‌صفحه صحنه و کاراکتر، نوار بالایی متقارن (پروفایل، اشتراک، ستاره‌ها/رتبه‌بندی) و تب شناور لایتنر
  - دیالوگ بریفینگ مرحله (`StageBriefingDialog`)، شیت ثبت‌نام درجا مهمان (`RegisterBottomSheet`) و پیش‌نمایش موردی مرحله قبلی

- [x] **لیست کامل مراحل (StageList)** (`openspec/specs/06-stage-list/spec.md`)
  - دریافت صفحه‌بندی‌شده مراحل در دسته‌های ۴۰تایی (`GET /api/v2/stages?page=1&pageSize=40`) با Load More خودکار هنگام اسکرول
  - نمایش گرید واکنش‌گرا در دسکتاپ/تبلت و درخت خط‌چین منحنی در موبایل با کارت‌های شیشه‌ای (`GlassCard`) و پس‌زمینه `NoiseBg`
  - ناوبری مستقیم به چت، اشتراک یا ورود و نمایش پیام پیش‌نیاز مرحله قبل

- [x] **پروفایل و تنظیمات کاربر (Profile & Settings)** (`openspec/specs/11-profile-settings/spec.md`)
  - مشاهده و ویرایش نام نمایشی و انتخاب آواتار
  - تغییر سطح زبان کاربر و مشاهده آمار پیشرفت/دستاوردها
  - انتخاب تم (روشن/تاریک/سیستم)، مشاهده وضعیت اشتراک، پشتیبانی و خروج از حساب

- [x] **آزمون تعیین سطح (Placement Test)** (`openspec/specs/12-placement-test/spec.md`)
  - دریافت سوالات آزمون، پاسخ‌دهی مرحله‌ای و خروج/پایان زودهنگام
  - ارزیابی پاسخ‌ها در سرور، نمایش نتیجه و سطح پیشنهادی + مرور سوالات

- [x] **جدول رتبه‌بندی (Leaderboard)** (`openspec/specs/10-leaderboard/spec.md`)
  - نمایش رتبه‌بندی کاربران در مسیر یادگیری (کلی و داخل شیت صفحه اصلی)

- [x] **چت و مکالمه هوش مصنوعی (AI Stage Chat & Evaluation)** (`openspec/specs/07-ai-stage-chat/spec.md`)
  - مکالمه متنی و صوتی با AI بر اساس سناریوی مرحله (شامل استریم پاسخ)
  - مدیریت اهداف مکالمه (Objectives)، تنظیمات چت و سطح زبان پاسخ
  - درخواست راهنما (Hint) در حین مکالمه
  - پایان مکالمه و ارزیابی عملکرد کاربر (Evaluation Rubric) و ثبت نمره/پیشرفت مرحله

- [x] **تبدیل گفتار به متن (STT - Speech to Text)** (`openspec/specs/08-speech-to-text/spec.md`)
  - ضبط صدا در پلتفرم‌های مختلف و مدیریت دسترسی میکروفون
  - تبدیل گفتار به متن هم به‌صورت درخواست HTTP و هم استریم لحظه‌ای روی WebSocket

- [x] **تبدیل متن به گفتار (TTS - Text to Speech)** (`openspec/specs/09-text-to-speech/spec.md`)
  - تولید و پخش صوت پیام‌های AI و کلمات با انتخاب صدا (Voice)

- [x] **دیکشنری و انتخاب کلمات (Dictionary & Word Lookup)** (`openspec/specs/13-dictionary/spec.md`)
  - انتخاب کلمه از متن پیام‌های چت و مشاهده معنی، تلفظ و جزئیات دیکشنری

- [x] **جعبه لایتنر و فلش‌کارت (Leitner Box)** (`openspec/specs/14-leitner-box/spec.md`)
  - افزودن کلمه از دیکشنری یا به‌صورت دستی به جعبه‌های لایتنر
  - مرور روزانه کارت‌های سررسیدشده (Due Cards) و ثبت نتیجه مرور
  - مشاهده کارت‌ها بر اساس باکس، حذف کارت و تنظیم یادآور مرور

- [x] **اشتراک، کد تخفیف و پرداخت (Subscriptions, Promo & Payments)** (`openspec/specs/15-subscriptions-payments/spec.md`)
  - نمایش پلن‌های اشتراک، اعمال کد تخفیف و تخفیف پویا
  - پرداخت از طریق زرین‌پال (وب/لینک بازگشت Deep Link) و پرداخت درون‌برنامه‌ای مارکت‌ها
  - کنترل دسترسی مراحل و امکانات پولی (Subscription Gate)

- [x] **اعلان‌ها (Push Notifications)** (`openspec/specs/16-push-notifications/spec.md`)
  - ثبت توکن دستگاه (FCM / Web Push) برای دریافت پوش نوتیفیکیشن

---

## ۳. پنل ادمین و وب‌سایت

- [x] **ورود ادمین، داشبورد و لاگ‌ها (Admin Auth, Dashboard & Audit)** (`openspec/specs/17-admin-auth-dashboard-audit/spec.md`)
  - ورود و نشست ادمین، داشبورد آمار کلی سیستم و مشاهده لاگ فعالیت‌های ادمین

- [x] **مدیریت کاربران و اشتراک‌ها (Admin Users & Subscriptions)** (`openspec/specs/18-admin-users-subscriptions/spec.md`)
  - لیست و جستجوی کاربران، مشاهده جزئیات، تغییر وضعیت کاربر و اعطا یا لغو اشتراک

- [x] **مدیریت مراحل، مدیا و تست صدا (Admin Stages, Media & Voice Lab)** (`openspec/specs/19-admin-stages-media-voicelab/spec.md`)
  - ساخت، ویرایش و مرتب‌سازی مراحل، آپلود تصویر/مدیا و محیط تست STT/TTS (Voice Lab)

- [x] **مدیریت کد تخفیف، اطلاعیه‌ها و پوش (Admin Promo, Announcements & Notifications)** (`openspec/specs/20-admin-promo-announcements-notifications/spec.md`)
  - ساخت/مدیریت کدهای تخفیف و گزارش مصرف، مدیریت اطلاعیه‌ها و ارسال نوتیفیکیشن

- [x] **صفحه لندینگ وب (Landing Page)** (`openspec/specs/21-landing-page/spec.md`)
  - معرفی محصول، امکانات، سناریوها، لایتنر، تعرفه‌ها و سوالات متداول
