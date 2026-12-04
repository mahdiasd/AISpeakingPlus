# Proposal: Web Leitner Dictionary Lookup & Preview (`14-leitner-box`)

## Why

In the React web client (`/leitner`), `AddCardSheet` currently asks the learner to manually enter the Persian meaning (`معنی فارسی`) and an optional example sentence (`جمله مثال`) alongside the English word. Instead, learners should only enter an English word, phrase, or sentence, clearly see that they need to tap a lookup button to fetch the meaning, phonetic transcription, examples, and pronunciation from the backend dictionary service (`POST /api/v2/dictionary/lookup`), preview the result, and then choose whether to add it to their Leitner deck (`POST /api/v2/leitner/cards` with `lexiconId`).

## What Changes

- **Domain (`@aispeaking/domain`)**:
  - Add `DictionaryEntry` model (`id`, `headword`, `phonetic`, `partOfSpeech`, `contextMeaningFa`, `otherMeaningsFa`, `definitionEn`, `sampleSentenceEn`, `sampleSentenceFa`, `audioUrl`) and `DictionaryRepository` (`lookup(word, contextSentence?)`).
  - Add `LookupDictionaryUseCase` with client-side validation aligned with `WordInputValidator` on the server (allows English words, phrases, and sentences up to 100 characters / 12 tokens).
  - Extend `AddLeitnerCardInput` and `AddLeitnerCardUseCase` so cards can be added via `lexiconId` (returned by dictionary lookup) without requiring manual `customWord` / `customMeaning`.
- **API Client (`@aispeaking/api`)**:
  - Add `DictionaryLookupRequestDto`, `DictionaryLookupResponseDto`, `DictionaryApi` (`POST /api/v2/dictionary/lookup`), mapper, and `DictionaryRepositoryImpl`.
  - Update `LeitnerRepositoryImpl.addCard` to send `lexiconId` when provided.
- **Feature Package (`@aispeaking/feature-leitner`)**:
  - Update `LeitnerContract` (`LeitnerUiState` and `LeitnerIntent`) and `useLeitnerController` to manage the two-step dictionary lookup + preview + add-to-Leitner lifecycle (loading, validation/server errors, preview state, audio playback, and adding to Box 1).
  - Redesign `AddCardSheet` so the learner enters an English word or sentence, sees a clear primary lookup button («مشاهده معنی و مثال») to fetch details from the backend, inspects the structured dictionary result (meaning, other meanings, English definition, phonetic, audio playback, bilingual sample sentence), and then taps «افزودن به لایتنر» if they want to save it.
- **Client App (`@aispeaking/client-app`)**:
  - Wire `DictionaryApi`, `DictionaryRepositoryImpl`, and `LookupDictionaryUseCase` in `src/di/container.ts` and pass `lookupDictionaryUseCase` into `useLeitnerController` in `src/routes/LeitnerRoute.tsx`.

## Capabilities

### New Capabilities
<!-- None — extends the existing 14-leitner-box web card creation flow using the existing 13-dictionary backend endpoint. -->

### Modified Capabilities
- `14-leitner-box`: replace manual meaning/example entry in the web client's Add Card flow with backend dictionary lookup (`POST /api/v2/dictionary/lookup`), structured result preview, and optional lexicon-backed card creation (`POST /api/v2/leitner/cards` with `lexiconId`).

## Impact

- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/features/leitner`, `web/apps/client-app`.
- **Updated OpenSpec docs**: `openspec/specs/14-leitner-box/spec.md` and `openspec/specs/14-leitner-box/spec-fa.md`.
- **No backend changes required**: `POST /api/v2/dictionary/lookup` and `POST /api/v2/leitner/cards` (with `lexiconId`) already exist on Ktor.
