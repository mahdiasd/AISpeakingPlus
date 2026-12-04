# Spec Delta: 14-leitner-box (Web Dictionary Lookup & Card Creation)

## MODIFIED Requirements

### Requirement: Web Leitner Dictionary Lookup Before Card Creation
The web client SHALL allow learners to enter an English word, phrase, or sentence (up to 100 characters and 12 words) in the Add Card sheet, present an explicit lookup action button to query `POST /api/v2/dictionary/lookup`, and render the returned meaning, phonetic transcription, part of speech, alternative meanings, bilingual example sentence, and pronunciation audio before the learner chooses to add the card.

#### Scenario: Looking up a word or sentence before adding
- **WHEN** an authenticated learner types an English word or sentence in the Add Card sheet and clicks the lookup button
- **THEN** the client calls `POST /api/v2/dictionary/lookup` and displays the fetched Persian meaning, phonetic transcription, part of speech, example sentence, and audio playback control

#### Scenario: Rejecting invalid or non-English input
- **WHEN** the learner enters blank, non-English, or invalid input and triggers lookup
- **THEN** the client displays a clear Persian validation or server error message without closing the sheet and allows immediate editing

#### Scenario: Adding the looked-up entry to Leitner
- **WHEN** the learner reviews the dictionary preview and clicks «افزودن به لایتنر»
- **THEN** the client posts `{ lexiconId }` to `POST /api/v2/leitner/cards`, appends the returned card to Box 1, updates statistics, and closes the sheet
