# Spec Delta: آزمون تعیین سطح (Placement Test)

## Purpose

تعریف رفتار آزمون تعیین سطح زبان انگلیسی شامل تولید جلسه ۲۰ سوالی از سطوح A1 تا C1، پاسخ‌دهی مرحله‌ای یا پایان زودهنگام، ارزیابی پاسخ‌ها در سرور، به‌روزرسانی سطح کاربر و مرور سوالات.

## ADDED Requirements

### Requirement: Stratified 20-Question Session Generation
The server SHALL generate a 20-question placement session on `GET /api/v2/placement/questions` (4 randomized questions per CEFR band from A1 to C1) with shuffled options and without exposing correct answers, supporting both authenticated users and guests (`optional = true`).

#### Scenario: دریافت سوالات آزمون تعیین سطح
- **WHEN** کاربر (لاگین‌شده یا مهمان) وارد صفحه آزمون تعیین سطح شود و کلاینت `GET /api/v2/placement/questions` را فراخوانی کند
- **THEN** سرور یک `sessionId` یکتا (`sess_<UUID>`) در دیتابیس ثبت کرده و ۲۰ سوال بدون کلید پاسخ صحیح برمی‌گرداند

### Requirement: Interactive Quiz Navigation and Early Finish
The client SHALL support option selection per question, forward/backward page navigation, exit confirmation (`PlacementExitConfirmDialog`), and early test completion (`PlacementEarlyFinishDialog`).

#### Scenario: پایان زودهنگام آزمون
- **WHEN** کاربر قبل از پاسخ به تمام سوالات گزینه پایان زودهنگام را زده و در `PlacementEarlyFinishDialog` تایید کند
- **THEN** کلاینت پاسخ‌های ثبت‌شده تا آن لحظه را برای ارزیابی به سرور ارسال می‌کند

### Requirement: CEFR Evaluation, Profile Sync, and Question Review
The server SHALL evaluate submitted answers on `POST /api/v2/placement/evaluate`, assign a CEFR level (`C1` if score >= 85% and C1 >= 3; `B2` if >= 70% and B2 >= 3; `B1` if >= 55% and B1 >= 2; `A2` if >= 35% and A2 >= 2; else `A1`), persist the level to `UserTable` for logged-in users, and return itemized `reviewItems`.

#### Scenario: ارزیابی آزمون و نمایش نتیجه و مرور سوالات
- **WHEN** کاربر آزمون را ثبت کند و سرور پاسخ `PlacementEvaluationResponseServerDto` را برگرداند
- **THEN** کلاینت `PlacementResultView` را با سطح پیشنهادی و عنوان/توضیح فارسی نمایش داده و امکان باز کردن `QuestionReviewDialog` برای مرور پاسخ‌های درست و غلط را فراهم می‌کند
