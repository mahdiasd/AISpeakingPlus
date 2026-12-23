# 13-dictionary Specification

## Purpose
Provides in-chat word and phrase token selection, validated context-aware dictionary lookup with lexicon caching, and immutable cached audio pronunciation serving.

## Requirements

### Requirement: Word Token Selection and Detail Sheet
The client SHALL provide `WordTokenSelectorSheet` to split AI chat messages into selectable word tokens for single or multi-word lookup and display structured results in `DictionaryDetailSheet`.

#### Scenario: Looking up a word or phrase from an AI chat bubble
- **WHEN** a user taps the dictionary action on an AI message and selects one or more word chips
- **THEN** the client queries `LookupWordUseCase` and renders lemma, phonetic transcription, part of speech, and contextual Persian translation

### Requirement: Validated Context-Aware Dictionary Lookup
The server SHALL validate lookup queries via `WordInputValidator` on `POST /api/v2/dictionary/lookup` (returning `400 Bad Request` for blank or invalid words) and return cached or LLM-generated `DictionaryLookupResponse`.

#### Scenario: Rejecting invalid or blank dictionary input
- **WHEN** a client sends a blank or non-English/inappropriate word to `POST /api/v2/dictionary/lookup`
- **THEN** the server responds with `400 Bad Request`

### Requirement: Cached Word Pronunciation Audio Serving
The server SHALL serve cached `.mp3` and `.wav` pronunciation files via `GET` and `HEAD` on `/audio_cache/words/{filename}` and `/api/v2/dictionary/audio/{filename}` with `Cache-Control: public, max-age=31536000, immutable` and `Accept-Ranges: bytes`.

#### Scenario: Downloading cached word pronunciation audio
- **WHEN** a client requests an existing word audio file at `/audio_cache/words/{filename}`
- **THEN** the server streams the audio file with immutable cache headers

### Requirement: React Web Interactive Word Token Selector Sheet
Tapping `دیکشنری` on any `AiChatItem` SHALL open `WordTokenSelectorSheet`, splitting the AI sentence into LTR word chips (`tokens` with cleaned `a-zA-Z0-9'` boundaries) that support single-word selection and contiguous multi-word range expansion or edge shrinking, displaying `"عبارت انتخاب‌شده:"`, `"پاک کردن انتخاب"`, and `"مشاهده در دیکشنری"`.

#### Scenario: Selecting a multi-word phrase contiguously from an AI message
- **WHEN** the user opens `WordTokenSelectorSheet` on an AI bubble and taps adjacent word chips sequentially
- **THEN** the contiguous span expands or shrinks cleanly from either edge, previews the joined English phrase in LTR, and passes `(selectedPhrase, sentenceContext)` to dictionary lookup on `"مشاهده در دیکشنری"`

#### Scenario: Tapping a disconnected word chip resets selection
- **WHEN** a user has one or more chips selected and taps a non-adjacent chip
- **THEN** the selection switches cleanly to the newly tapped single token

### Requirement: React Web In-Chat Dictionary Detail Sheet, Pronunciation, and Leitner Save
Selecting a phrase SHALL close `WordTokenSelectorSheet`, open `DictionaryDetailSheet`, invoke `LookupDictionaryUseCase` (`POST /api/v2/dictionary/lookup`), play pronunciation audio (`entry.audioUrl` or `/api/v2/tts/speak?text={displayHeadword}`) with animated equalizer bars while stopping any active AI chat voice, and save the entry to Box 1 via `AddLeitnerCardUseCase` (`POST /api/v2/leitner/cards`) on `"+ افزودن به لایتنر"`.

#### Scenario: Viewing dictionary details and playing pronunciation audio from chat
- **WHEN** `POST /api/v2/dictionary/lookup` succeeds for the selected word or phrase
- **THEN** `DictionaryDetailSheet` displays headword, POS badge, IPA phonetic, pronunciation play/pause chip, `"معنی در این جمله:"` in Serene Cyan, optional English definition, `"سایر معانی:"`, `"مثال کاربردی:"`, and `"+ افزودن به لایتنر"`

#### Scenario: Handling invalid word or network errors in DictionaryDetailSheet
- **WHEN** `POST /api/v2/dictionary/lookup` returns `400 Bad Request` or a network failure
- **THEN** `DictionaryDetailSheet` renders a Coral alert card showing `"کلمه نامعتبر"` with `"متوجه شدم"` for invalid input or `"تلاش مجدد"` for retryable errors
