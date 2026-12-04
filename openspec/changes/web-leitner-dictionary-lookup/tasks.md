# Tasks

## 1. Domain & API Client (`@aispeaking/domain`, `@aispeaking/api`)

- [x] 1.1 Add `DictionaryEntry` model, `DictionaryRepository` interface, and `LookupDictionaryUseCase` (with client-side validation aligned with `WordInputValidator` for words/phrases/sentences up to 100 chars and 12 words) in `web/packages/domain`, plus unit tests (`pnpm --dir web --filter @aispeaking/domain test` passes)
- [x] 1.2 Extend `AddLeitnerCardInput` and `AddLeitnerCardUseCase` in `web/packages/domain` to support adding cards via `lexiconId` without requiring manual `customWord`/`customMeaning`, and verify domain tests pass
- [x] 1.3 Add `DictionaryLookupRequestDto`, `DictionaryLookupResponseDto`, `DictionaryApi` (`POST /api/v2/dictionary/lookup`), `dictionaryMapper`, and `DictionaryRepositoryImpl` in `web/packages/api-client`, and update `LeitnerRepositoryImpl` to pass `lexiconId`, with repository unit tests (`pnpm --dir web --filter @aispeaking/api test` passes)

## 2. Leitner Feature UI & Controller (`@aispeaking/feature-leitner`)

- [x] 2.1 Update `LeitnerContract.ts` and `useLeitnerController.ts` with `LOOKUP_WORD`, `LOOKUP_RESET`, and `ADD_LEXICON_CARD` intents/states (`isLookingUp`, `lookupError`, `lookupEntry`) and add controller unit tests covering lookup success, invalid input error, and adding the looked-up card
- [x] 2.2 Redesign `AddCardSheet.tsx` and `LeitnerScreen.css` for the two-step flow: English word/sentence input + explicit «مشاهده معنی و مثال» lookup button, followed by dictionary preview (headword, phonetic, POS, audio playback, Persian meaning, other meanings, English definition, bilingual sample sentence) and «افزودن به لایتنر» / «تغییر عبارت» actions, and update `LeitnerScreen.test.tsx` (`pnpm --dir web --filter @aispeaking/feature-leitner test` passes)

## 3. Client App Wiring & Verification (`@aispeaking/client-app`)

- [x] 3.1 Wire `DictionaryApi`, `DictionaryRepositoryImpl`, and `LookupDictionaryUseCase` in `web/apps/client-app/src/di/container.ts` and pass `lookupDictionaryUseCase` to `useLeitnerController` in `web/apps/client-app/src/routes/LeitnerRoute.tsx`
- [x] 3.2 Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors
- [x] 3.3 Run Playwright browser verification on `/leitner` (desktop `1280x900` and mobile `390x844`, light and dark themes) verifying the lookup-then-add flow, RTL/BiDi layout, and zero console/page errors
