# 14-leitner-box Specification

## Purpose
Provides a 5-box Leitner spaced repetition flashcard deck with lexicon and custom card creation, 1-step-back review progression, box statistics, and daily study reminder scheduling.

## Requirements

### Requirement: Flashcard Deck Retrieval, Creation, and Deletion
The server SHALL require `USER_JWT_NAME` authentication on `/api/v2/leitner/cards` to list cards (filterable by `box` 1–5 and `dueOnly`), add cards from `lexiconId` or validated `customWord`, and delete cards by `cardId`.

#### Scenario: Adding a custom flashcard with validation
- **WHEN** an authenticated user posts a valid `customWord` or `lexiconId` to `POST /api/v2/leitner/cards`
- **THEN** the server persists the flashcard in Box 1 and returns `UserFlashcard`

### Requirement: Web Leitner Dictionary Lookup Before Card Creation
The web client SHALL allow learners to enter an English word, phrase, or sentence (up to 100 characters and 12 words) in the Add Card sheet, present an explicit lookup action button to query `POST /api/v2/dictionary/lookup`, and render the returned meaning, phonetic transcription, part of speech, alternative meanings, bilingual example sentence, and pronunciation audio before the learner chooses to add the card.

#### Scenario: Looking up a word or sentence before adding
- **WHEN** an authenticated learner types an English word or sentence in the Add Card sheet and clicks the lookup button
- **THEN** the client calls `POST /api/v2/dictionary/lookup` and displays the fetched Persian meaning, phonetic transcription, part of speech, example sentence, and audio playback control

#### Scenario: Adding the looked-up entry to Leitner
- **WHEN** the learner reviews the dictionary preview and clicks «افزودن به لایتنر»
- **THEN** the client posts `{ lexiconId }` to `POST /api/v2/leitner/cards`, appends the returned card to Box 1, updates statistics, and closes the sheet

### Requirement: 5-Box Spaced Repetition Review Progression
The server SHALL process card reviews on `POST /api/v2/leitner/review`, advancing remembered cards by 1 box (up to Box 5) using intervals `{1: 1, 2: 3, 3: 7, 4: 14, 5: 30}` days and dropping forgotten cards by 1 box (minimum Box 1).

#### Scenario: Reviewing a remembered card in Box 2
- **WHEN** an authenticated user submits `remembered = true` for a Box 2 card
- **THEN** the server moves the card to Box 3 and schedules the next review 7 days ahead

### Requirement: Leitner Statistics and Daily Reminder Configuration
The server SHALL return total, due, and per-box card counts on `GET /api/v2/leitner/stats` and `/box-counts`, and persist daily study reminder time (`HH:mm`) and `enabled` flag on `GET`/`POST /api/v2/leitner/reminder-time`.

#### Scenario: Updating daily study reminder time
- **WHEN** an authenticated user posts `hour = 20`, `minute = 30`, `enabled = true` to `POST /api/v2/leitner/reminder-time`
- **THEN** the server stores `"20:30"` and returns `ReminderTimeResponse`

### Requirement: Web Leitner Display, Tabs, and Browser Reminder Notifications
The web client SHALL render all numeric values on the Leitner screen (statistics, tab counts, box labels, due-day counts, review progress, and reminder time steppers) using English (Latin) digits (`0-9`), SHALL display filter tabs for `آماده مرور` (`due`, selected by default) and Boxes `1`–`5` without an `همه` (`all`) tab, and SHALL request browser notification permission and schedule a local browser/Service Worker notification at the configured daily reminder time when `enabled = true`.

#### Scenario: Viewing Leitner deck with English digits and without All tab
- **WHEN** an authenticated learner opens `/leitner`
- **THEN** the filter tabs start with `آماده مرور` (active by default) followed by `جعبه 1` through `جعبه 5` with no `همه` tab, and all numbers across stats, cards, and modals use English digits (`0-9`)

#### Scenario: Scheduling and firing a browser study reminder notification
- **WHEN** an authenticated learner enables the daily reminder in the Reminder sheet, grants browser notification permission, and saves a target `HH:mm` time
- **THEN** the web client persists the setting to the server, schedules a local timer/check for `HH:mm`, and displays a browser notification via the active Service Worker (or `Notification` fallback) when that time arrives
