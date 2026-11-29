# Proposal: Leitner Box & Spaced Repetition

## Why

The 5-box Leitner spaced repetition flashcard system—supporting lexicon and custom cards, 1/3/7/14/30-day review intervals, 1-step-back failure penalty, stats/box-counts, and daily study reminder configuration—is implemented across `feature/leitner` and `server/.../leitner` and needs an official OpenSpec baseline.

## What Changes

- **Flashcard Management (`/api/v2/leitner/cards`, `/cards/{cardId}`, `/stats`, `/box-counts`)**: Lists cards filtered by `box` (1–5) or `dueOnly`, adds cards from `lexiconId` or validated `customWord`, deletes cards, and reports per-box and due counts.
- **Spaced Repetition Review (`POST /api/v2/leitner/review`)**: Advances remembered cards 1 box (up to Box 5) with intervals `{1: 1d, 2: 3d, 3: 7d, 4: 14d, 5: 30d}`, and drops forgotten cards by 1 box (minimum Box 1).
- **Daily Study Reminders (`GET`/`POST /api/v2/leitner/reminder-time`)**: Stores `reminderTime` (`HH:mm`) and `enabled` state in Redis/DB for daily Leitner notifications.

## Capabilities

### New Capabilities
- `12-leitner-box`: 5-box spaced repetition deck management, review progression/penalty, statistics, and daily reminder scheduling.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/leitner/`, `feature/main/JourneyMapScreen.kt` (edge tab badge)
- **Server**: `server/.../feature/leitner/` (`LeitnerRouting.kt`, `LeitnerService.kt`, `UserFlashcardTable.kt`, `UserLeitnerSettingsTable.kt`)
