# Design: Web Leitner Dictionary Lookup & Preview

## Context

See `proposal.md` for motivation. Currently, `@aispeaking/feature-leitner` renders `AddCardSheet` with three manual inputs (`customWord`, `customMeaning`, `customExample`) and calls `POST /api/v2/leitner/cards` with `customWord` and `customMeaning`. Meanwhile, the Ktor backend already provides `POST /api/v2/dictionary/lookup` (which validates words, phrases, and short sentences up to 100 chars / 12 tokens via `WordInputValidator` + AI lexicography, persists/caches a `LexiconEntry`, synthesizes Kokoro audio, and returns `DictionaryLookupResponse` with `id`), and `POST /api/v2/leitner/cards` accepts `{ lexiconId }` to create a lexicon-linked `UserFlashcard`.

## Goals / Non-Goals

**Goals:**
- Provide a clean, reusable `@aispeaking/domain` + `@aispeaking/api` dictionary lookup vertical (`DictionaryEntry`, `DictionaryRepository`, `LookupDictionaryUseCase`, `DictionaryApi`, `DictionaryRepositoryImpl`) matching `/api/v2/dictionary/lookup`.
- Update `AddLeitnerCardInput` and `AddLeitnerCardUseCase` so `lexiconId` is a first-class input path alongside legacy `customWord`.
- Redesign `AddCardSheet` as a two-step guided flow:
  1. **Step 1 — Input & Explicit Lookup CTA**: Single LTR input supporting words, phrases, or short sentences (max 100 chars) + helper text explaining that tapping the button fetches meaning and examples + primary button «مشاهده معنی و مثال» (also triggered by Enter).
  2. **Step 2 — Dictionary Preview & Optional Add**: Displays headword, part-of-speech badge, IPA phonetic, `LeitnerAudioButton` (if `audioUrl` is present), primary Persian meaning, other Persian meanings, English definition, and bilingual sample sentence (`sampleSentenceEn` / `sampleSentenceFa`), followed by primary «افزودن به لایتنر» and secondary «تغییر عبارت» / «انصراف» actions.

**Non-Goals:**
- In-chat word token selection (`WordTokenSelectorSheet` for `13-dictionary`) is not part of this change.
- Modifying Ktor backend endpoints or KMP Compose UI (`feature/leitner`).

## Decisions

1. **Two-step state inside `LeitnerUiState` (`addLookupEntry`, `isLookingUp`, `lookupError`) rather than a separate nested modal**:
   - Keeping the lookup input and preview inside `AddCardSheet` avoids stacked modals on mobile and web, keeps focus management simple, and lets the user see their typed query right above or switch back to edit with one tap.
2. **Client-side validation aligned with `WordInputValidator`**:
   - Allow letters, digits, spaces, apostrophes, hyphens, and basic punctuation (`. , ! ? / &`) up to 100 characters and 12 words, rejecting non-English characters (e.g., Persian letters) immediately before hitting the network, while letting the server handle deeper lexical/AI validation (`400 Bad Request`).
3. **Reuse `lexiconId` on `POST /api/v2/leitner/cards`**:
   - When `addCard` is called with `lexiconId`, `LeitnerRepositoryImpl` sends `{ lexiconId }` so the server links the `UserFlashcard` to the cached `LexiconEntry` and populates `headword`, `phonetic`, `partOfSpeech`, `meaningFa`, `exampleEn`, `exampleFa`, and `audioUrl`.

## Risks / Trade-offs

- **AI dictionary lookup latency (1–3s for uncached words/sentences)** → Show a clear loading spinner on the lookup button («در حال دریافت معنی…») and disable duplicate submits while in flight.
- **Duplicate card or 400 error from `POST /api/v2/leitner/cards`** → Surface `addError` inline inside `AddCardSheet` without losing the looked-up preview.
