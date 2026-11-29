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
