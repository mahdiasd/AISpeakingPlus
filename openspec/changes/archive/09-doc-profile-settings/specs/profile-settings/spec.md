# Spec Delta: پروفایل و تنظیمات کاربر (Profile & Settings)

## Purpose

تعریف رفتار مشاهده پروفایل کاربر، ویرایش نام مستعار و آواتار، انتخاب سطح زبان، مدیریت تم برنامه (روشن/تاریک/سیستم)، نمایش وضعیت اشتراک و آمار، و خروج از حساب کاربری.

## ADDED Requirements

### Requirement: Detailed User Profile Retrieval
The system SHALL fetch `DetailedUserProfileResponse` via `GET /api/v2/user/profile` for authenticated users and render user identity, total stars, language level, subscription status, or a guest banner (`GuestBannerCard`) when in guest mode.

#### Scenario: بارگذاری پروفایل کاربر احراز هویت‌شده
- **WHEN** کاربر وارد صفحه پروفایل می‌شود و `ProfileViewModel.loadProfile()` اجرا می‌گردد
- **THEN** سیستم پروفایل کاربر را دریافت کرده، ویژگی‌های آنالیتیکس (`languageLevel`, `accessTier`, `totalStars`) را ثبت و کارت‌های پروفایل، آمار و اشتراک را نمایش می‌دهد

### Requirement: Nickname, Avatar, and Language Level Updates
The system SHALL validate nickname length between 2 and 50 characters on both client and server (`PUT /api/v2/user/profile`) and allow updating `nickName`, `avatar`, and `languageLevel` via `UpdateProfileRequest`.

#### Scenario: ویرایش نام مستعار نامعتبر (کوتاه‌تر از ۲ نویسه)
- **WHEN** کاربر نام مستعار با طول کمتر از ۲ یا بیشتر از ۵۰ نویسه ثبت کند
- **THEN** کلاینت (و در درخواست مستقیم، سرور با کد `400 Bad Request`) خطای «نام مستعار باید بین ۲ تا ۵۰ نویسه باشد» را نمایش داده و درخواست را رد می‌کند

#### Scenario: تغییر آواتار یا سطح زبان
- **WHEN** کاربر از `AvatarPickerDialog` آواتار جدید یا از `LevelPickerBottomSheet` سطح جدید انتخاب کند
- **THEN** سیستم تغییر را از طریق `UpdateUserProfileUseCase` به سرور ارسال کرده و `ProfileUiState` را با پروفایل جدید به‌روزرسانی می‌کند

### Requirement: Theme Mode Persistence and Account Sign-Out
The system SHALL persist selected `ThemeMode` (Light, Dark, System) via `ThemeRepository` and `ThemeController`, and SHALL clear the active session via `authRepository.logout()` upon confirmation in `SignOutConfirmDialog`.

#### Scenario: تغییر تم برنامه
- **WHEN** کاربر در `ThemeSelectionCard` یکی از حالت‌های روشن، تاریک یا سیستم را انتخاب کند
- **THEN** تم بلافاصله در `ThemeController` اعمال شده و در `ThemeRepository` ذخیره می‌شود

#### Scenario: خروج از حساب کاربری
- **WHEN** کاربر در `SignOutConfirmDialog` خروج را تایید کند
- **THEN** سیستم رویداد خروج را در آنالیتیکس ثبت کرده، `authRepository.logout()` را اجرا می‌کند و کاربر را به صفحه ورود یا مسیر تعیین‌شده هدایت می‌نماید
