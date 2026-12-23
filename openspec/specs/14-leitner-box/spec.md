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
The web client SHALL render all numeric values on the Leitner screen (statistics, tab counts, box labels, due-day counts, review progress, and reminder time steppers/presets) using Persian digits (`۰-۹` via `toFaDigits`), SHALL display filter tabs for `آماده مرور` (`due`, selected by default) and Boxes `۱`–`۵` without an `همه` (`all`) tab, and SHALL support daily reminder configuration (including quick time presets and browser/FCM push notification setup).

#### Scenario: Viewing Leitner deck with Persian digits and without All tab
- **WHEN** an authenticated learner opens `/leitner`
- **THEN** the filter tabs start with `آماده مرور` (active by default) followed by `جعبه ۱` through `جعبه ۵` with no `همه` tab, and numbers across stats, cards, and modals use Persian digits (`۰-۹`)

#### Scenario: Scheduling a daily study reminder
- **WHEN** an authenticated learner enables the daily reminder in the Reminder sheet, selects a time via steppers or quick presets, and saves
- **THEN** the web client persists the `HH:mm` setting and `enabled` flag to the server and coordinates notification permission/registration with the active push flow

#### Scenario: Guest access on Leitner route
- **WHEN** the session is a guest (no token)
- **THEN** the client issues no Leitner API request, renders a guest prompt, and routes sign-in actions to `/login`

### Requirement: Web Card Creation, Inspection and Deletion
The web client SHALL allow adding custom flashcards (validated English headword + Persian meaning), inspecting a card via a 3D flip front/back view with box badge, next-review label and audio playback, and deleting a card.

#### Scenario: Adding a custom flashcard
- **WHEN** the learner submits a Latin headword and a Persian meaning in the add sheet
- **THEN** the client posts to `POST /api/v2/leitner/cards`, appends the returned card to the grid, and increments the Box 1 and total counts

#### Scenario: Deleting a card from the detail modal
- **WHEN** the learner confirms delete inside the focused card modal
- **THEN** the client calls `DELETE /api/v2/leitner/cards/{cardId}`, removes the tile, and closes the modal

### Requirement: Web Coverflow Review Session
The web client SHALL provide a full-screen 3D coverflow review session over the due cards with tap-to-flip and «بلدم» / «بلد نیستم» actions that record `POST /api/v2/leitner/review`, updating box counts and progress live, and ending on a completion summary.

#### Scenario: Reviewing a due card
- **WHEN** the learner taps «بلدم» for the current card
- **THEN** the client posts `remembered = true`, advances the pager, and reflects the promoted box in the statistics

#### Scenario: Completing the session
- **WHEN** the last queued card is answered
- **THEN** the client shows a celebratory summary with the promoted and demoted counts
