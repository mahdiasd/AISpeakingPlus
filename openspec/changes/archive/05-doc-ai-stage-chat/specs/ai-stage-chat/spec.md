# Spec Delta: چت و مکالمه هوش مصنوعی (AI Stage Chat & Evaluation)

## Purpose

تعریف رفتار مکالمه متنی و صوتی با هوش مصنوعی بر اساس سناریوی هر مرحله، استریم پاسخ، بازخورد گرامری، راهنمای حین مکالمه، تنظیمات چت و ارزیابی پایانی عملکرد کاربر.

## ADDED Requirements

### Requirement: Streaming and Turn-Based AI Stage Conversation
The server SHALL process stage dialogue turns on `POST /api/v2/stages/{stageId}/chat` and stream SSE events (`chunk`, `text_done`, `done`, `error`) on `POST /api/v2/stages/{stageId}/chat/stream` after enforcing stage access, returning AI reply, Persian translation, grammar feedback, `objectiveCompleted` flag, and optional `audioUrl`.

#### Scenario: دریافت پاسخ استریم در مکالمه مرحله
- **WHEN** کاربر پیام متنی یا صوتی تبدیل‌شده را در صفحه چت ارسال کند
- **THEN** سرور رویدادهای `chunk` را به‌صورت لحظه‌ای، سپس `text_done` و در نهایت `done` (شامل `audioUrl` و بازخورد گرامری) استریم می‌کند و کلاینت حباب پیام را به‌روزرسانی می‌نماید

### Requirement: Conversational Hint Generation
The server SHALL generate an English reply suggestion and Persian explanation on `POST /api/v2/stages/{stageId}/hint` based on stage history and `userLevel`, while the client tracks `hintsUsedCount` and displays `HintSuggestionCue`.

#### Scenario: درخواست راهنما در حین مکالمه
- **WHEN** کاربر گزینه راهنما را زده و در `HintConfirmDialog` تایید کند
- **THEN** کلاینت `hintsUsedCount` را افزایش داده، پیشنهاد و توضیح فارسی را از سرور دریافت و در `HintSuggestionCue` نمایش می‌دهد

### Requirement: Objectives, Chat Settings, and Rubric Evaluation
The system SHALL allow viewing stage objectives (`ObjectiveSheet`) and adjusting chat/language settings (`ChatSettingsSheet`, `LanguageLevelSheet`), and SHALL evaluate stage completion on `POST /api/v2/stages/{stageId}/evaluate` using `EvaluationRubricService` (`totalPenalties = grammarErrorsCount + hintsUsedCount`; 3 stars for 0 penalties, 2 for 1, 1 for 2, 0 for 3+ or incomplete objective).

#### Scenario: پایان مکالمه با تکمیل هدف و بدون خطا یا راهنما
- **WHEN** کاربر با تکمیل هدف (`objectiveCompleted = true`)، صفر خطای گرامری و صفر راهنما مکالمه را به پایان برساند
- **THEN** سرور ۳ ستاره و نمره ۱۰۰ را محاسبه کرده، پیشرفت کاربر را ذخیره می‌کند و `unlockedNextStage = true` را برمی‌گرداند

#### Scenario: پایان مکالمه قبل از تکمیل هدف
- **WHEN** کاربر با `objectiveCompleted = false` مکالمه را به پایان برساند
- **THEN** سرور ۰ ستاره و نمره ۰ اختصاص داده و پیام راهنمای تکمیل ماموریت را برمی‌گرداند
