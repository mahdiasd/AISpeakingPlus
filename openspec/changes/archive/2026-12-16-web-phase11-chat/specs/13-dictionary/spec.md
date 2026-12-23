# Spec Delta: 13-dictionary (React Web In-Chat Word Token Selector & Dictionary Sheet)

## ADDED Requirements

### Requirement: React Web Interactive Word Token Selector Sheet
Tapping `دیکشنری` on any `AiChatItem` SHALL open `WordTokenSelectorSheet`, splitting the AI sentence into LTR word chips (`tokens` with cleaned `a-zA-Z0-9'` boundaries) that support single-word selection and contiguous multi-word range expansion or edge shrinking, displaying `"عبارت انتخاب‌شده:"`, `"پاک کردن انتخاب"`, and `"مشاهده در دیکشنری"`.

#### Scenario: Selecting a multi-word phrase contiguously from an AI message
- **WHEN** the user opens `WordTokenSelectorSheet` on an AI bubble and taps adjacent word chips sequentially
- **THEN** the contiguous span expands or shrinks cleanly from either edge, previews the joined English phrase in LTR, and passes `(selectedPhrase, sentenceContext)` to dictionary lookup on `"مشاهده در دیکشنری"`

#### Scenario: Tapping a disconnected word chip resets selection
- **WHEN** a user has one or more chips selected and taps a non-adjacent chip
- **THEN** the selection switches cleanly to the newly tapped single token

### Requirement: React Web In-Chat Dictionary Detail Sheet, Pronunciation, and Leitner Save
Selecting a phrase SHALL close `WordTokenSelectorSheet`, open `DictionaryDetailSheet`, invoke `LookupDictionaryUseCase` (`POST /api/v2/dictionary/lookup`), play Kokoro pronunciation audio (`entry.audioUrl` or `/api/v2/tts/speak?text={displayHeadword}`) with animated equalizer bars while stopping any active AI chat voice, and save the entry to Box 1 via `AddLeitnerCardUseCase` (`POST /api/v2/leitner/cards`) on `"+ افزودن به لایتنر"`.

#### Scenario: Viewing dictionary details and playing pronunciation audio from chat
- **WHEN** `POST /api/v2/dictionary/lookup` succeeds for the selected word or phrase
- **THEN** `DictionaryDetailSheet` displays headword, POS badge, IPA phonetic, pronunciation play/pause chip, `"معنی در این جمله:"` in Serene Cyan, optional English definition, `"سایر معانی:"`, `"مثال کاربردی:"`, and `"+ افزودن به لایتنر"`

#### Scenario: Handling invalid word or network errors in DictionaryDetailSheet
- **WHEN** `POST /api/v2/dictionary/lookup` returns `400 Bad Request` or a network failure
- **THEN** `DictionaryDetailSheet` renders a Coral alert card showing `"کلمه نامعتبر"` with `"متوجه شدم"` for invalid input or `"تلاش مجدد"` for retryable errors
