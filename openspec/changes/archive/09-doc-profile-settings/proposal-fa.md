# پروپوزال: مستندسازی پروفایل و تنظیمات کاربر (Profile & Settings)

## چرا (Why)

صفحه پروفایل و تنظیمات کاربر شامل نمایش آمار پیشرفت، ویرایش نام مستعار و آواتار، تغییر سطح زبان، مدیریت تم (روشن/تاریک/سیستم)، وضعیت اشتراک، دسترسی به آزمون تعیین سطح، پشتیبانی و خروج از حساب در پروژه پیاده‌سازی شده است و باید در OpenSpec مستند شود.

## چه چیزهایی مستند می‌شود (What Changes)

- **دریافت و نمایش پروفایل (`GET /api/v2/user/profile` و `ProfileViewModel`)**: دریافت `DetailedUserProfileResponse` شامل اطلاعات کاربر، مجموع ستاره‌ها (`totalStars`)، سطح زبان (`languageLevel`)، وضعیت اشتراک و بنر مهمان (`GuestBannerCard`) برای کاربران مهمان.
- **ویرایش نام مستعار و آواتار (`PUT /api/v2/user/profile`)**: اعتبارسنجی طول نام مستعار (بین ۲ تا ۵۰ نویسه در کلاینت و سرور)، انتخاب آواتار از دیالوگ (`AvatarPickerDialog`) و تغییر سطح زبان (`LevelPickerBottomSheet`).
- **تنظیمات تم و خروج از حساب**: ذخیره و اعمال تم (`ThemeMode`: روشن، تاریک، سیستم) از طریق `ThemeRepository` و `ThemeController`، کارت وضعیت اشتراک (`SubscriptionCard`)، کارت پشتیبانی (`SupportCard`) و تایید خروج (`SignOutConfirmDialog` + `authRepository.logout()`).

## قابلیت‌ها (Capabilities)

### قابلیت‌های جدید (New Capabilities)
- `profile-settings`: مشاهده و ویرایش پروفایل کاربر، انتخاب آواتار و سطح زبان، تغییر تم برنامه، مشاهده آمار دستاوردها و اشتراک، و خروج از حساب.

### قابلیت‌های تغییریافته (Modified Capabilities)
<!-- قابلیت موجودی تغییر نمی‌کند؛ مستندسازی وضعیت فعلی پیاده‌سازی‌شده -->

## دامنه اثر (Impact)

- **کلاینت**: `feature/profile/` (`ProfileScreen`, `ProfileViewModel`, `component/*`, تست‌های واحد `ProfileViewModelNickNameTest` و `ProfileViewModelThemeTest`)
- **سرور**: `server/.../feature/user/routing/UserRouting.kt`, `server/.../feature/user/repository/UserRepo.kt`, `server/.../feature/user/dto/UserProfileDtos.kt`
