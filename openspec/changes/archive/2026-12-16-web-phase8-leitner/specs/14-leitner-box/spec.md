# Spec Delta: 14-leitner-box (Web Client)

## ADDED Requirements

### Requirement: Web Leitner Deck Screen
The React web client SHALL expose a `/leitner` route rendering the user flashcard deck with box filter tabs (`همه`, `آماده مرور`, `جعبه ۱`..`جعبه ۵`) carrying live counts, a responsive card grid with per-box ambient glow, and loading / error-with-retry / empty states.

#### Scenario: Filtering the deck by box
- **WHEN** an authenticated learner selects the `جعبه ۲` tab
- **THEN** the grid displays only the cards that currently belong to Box 2 and the active tab count matches the rendered cards

#### Scenario: Guest access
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

### Requirement: Web Daily Reminder Configuration
The web client SHALL let learners configure the daily study reminder time with a keyboardless hour/minute stepper and an enable toggle, persisting via `GET`/`POST /api/v2/leitner/reminder-time`.

#### Scenario: Saving a reminder time
- **WHEN** the learner adjusts the hour/minute steppers and confirms
- **THEN** the client POSTs the `HH:mm` time and enabled flag and shows the saved value in the reminder sheet preview
