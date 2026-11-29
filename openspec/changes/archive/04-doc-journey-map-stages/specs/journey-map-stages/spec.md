# Spec Delta: نقشه مسیر و لیست مراحل (Journey Map & Stages)

## Purpose

تعریف رفتار نقشه مسیر آموزشی، لیست دسته‌بندی‌شده مراحل، منطق قفل و باز بودن مراحل بر اساس پیشرفت و اشتراک، نمایش بریفینگ مرحله و ویدیوی معرفی.

## ADDED Requirements

### Requirement: Stage Catalog Retrieval and Lock Status Evaluation
The server SHALL return the ordered stage catalog on `GET /api/v2/stages` (supporting both guest and authenticated users while rejecting suspended users) with per-stage lock status (`UNLOCKED`, `LOCKED_PREVIOUS_STAGE`, `LOCKED_SUBSCRIPTION`) and user progress.

#### Scenario: دریافت لیست مراحل در نقشه مسیر یا لیست مراحل
- **WHEN** کلاینت درخواست `GET /api/v2/stages` ارسال کند
- **THEN** سرور کاتالوگ کامل مراحل را همراه با وضعیت قفل و ستاره‌های کسب‌شده کاربر برمی‌گرداند و کلاینت آن‌ها را بر اساس `orderIndex` مرتب می‌کند

### Requirement: Stage Access Enforcement and Paywall/Register Prompts
The system SHALL enforce stage access on `GET /api/v2/stages/{stageId}` via `enforceStageAccess` (returning `401 Unauthorized` for guest-restricted stages or `402 PaymentRequired` for subscription-gated stages) and display `RegisterBottomSheet` or paywall/lock feedback on the client.

#### Scenario: کلیک روی مرحله قفل‌شده به دلیل نیاز به مرحله قبل
- **WHEN** کاربر روی مرحله‌ای با وضعیت `LOCKED_PREVIOUS_STAGE` کلیک کند
- **THEN** `StagesListViewModel` رویداد آنالیتیکس کلیک قفل را ثبت کرده و پیام «برای باز شدن این مرحله، اول باید مرحله قبل رو تموم کنی.» را نمایش می‌دهد

#### Scenario: کلیک روی مرحله نیازمند ثبت‌نام یا اشتراک
- **WHEN** کاربر مهمان یا فاقد اشتراک روی مرحله‌ای قفل‌شده کلیک کند
- **THEN** `JourneyMapViewModel` حسب مورد `RegisterBottomSheet` یا دیالوگ اشتراک (`selectedStageForPaywall`) را نمایش می‌دهد

### Requirement: Stage Briefing, Past Stage Preview, and Intro Video
The system SHALL display `StageBriefingDialog` with stage objectives and characters before starting a stage, allow previewing `pastStages` on the journey map, and support playing/skipping `IntroVideoScreen`.

#### Scenario: مشاهده بریفینگ و شروع مرحله
- **WHEN** کاربر مرحله بازشده‌ای را در نقشه مسیر انتخاب کند
- **THEN** سیستم `StageBriefingDialog` را با جزئیات سناریو و اهداف مرحله نمایش می‌دهد و پس از تایید به `StageChatRoute` هدایت می‌کند
